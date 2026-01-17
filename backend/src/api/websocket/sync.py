"""
WebSocket sync handler for real-time document synchronization.

Implements:
- Yjs CRDT synchronization
- Collaborative cursor awareness
- Conflict detection and resolution
"""

import asyncio
import json
import logging
from typing import Dict, Set, Optional, Any
from dataclasses import dataclass, field
from datetime import datetime

from fastapi import WebSocket, WebSocketDisconnect, Depends, Query
from starlette.websockets import WebSocketState

from ...lib.auth import verify_token, get_current_user_id
from ...services.sync_service import SyncService
from ...services.document_service import DocumentService

logger = logging.getLogger(__name__)


@dataclass
class ConnectedClient:
    """Represents a connected WebSocket client."""
    websocket: WebSocket
    user_id: str
    document_id: str
    connected_at: datetime = field(default_factory=datetime.utcnow)
    last_activity: datetime = field(default_factory=datetime.utcnow)
    awareness_state: Dict[str, Any] = field(default_factory=dict)


class ConnectionManager:
    """Manages WebSocket connections for document synchronization."""
    
    def __init__(self):
        # document_id -> set of connected clients
        self._connections: Dict[str, Set[ConnectedClient]] = {}
        # user_id -> client
        self._user_connections: Dict[str, ConnectedClient] = {}
        self._lock = asyncio.Lock()
    
    async def connect(
        self, 
        websocket: WebSocket, 
        document_id: str, 
        user_id: str
    ) -> ConnectedClient:
        """Accept a new WebSocket connection."""
        await websocket.accept()
        
        client = ConnectedClient(
            websocket=websocket,
            user_id=user_id,
            document_id=document_id,
        )
        
        async with self._lock:
            if document_id not in self._connections:
                self._connections[document_id] = set()
            self._connections[document_id].add(client)
            self._user_connections[user_id] = client
        
        logger.info(f"Client connected: user={user_id}, document={document_id}")
        return client
    
    async def disconnect(self, client: ConnectedClient):
        """Remove a client from the connection manager."""
        async with self._lock:
            if client.document_id in self._connections:
                self._connections[client.document_id].discard(client)
                if not self._connections[client.document_id]:
                    del self._connections[client.document_id]
            
            if client.user_id in self._user_connections:
                del self._user_connections[client.user_id]
        
        logger.info(f"Client disconnected: user={client.user_id}")
    
    async def broadcast_to_document(
        self, 
        document_id: str, 
        message: bytes | dict,
        exclude_user: Optional[str] = None
    ):
        """Broadcast a message to all clients connected to a document."""
        if document_id not in self._connections:
            return
        
        clients = list(self._connections[document_id])
        
        for client in clients:
            if exclude_user and client.user_id == exclude_user:
                continue
            
            try:
                if client.websocket.client_state == WebSocketState.CONNECTED:
                    if isinstance(message, bytes):
                        await client.websocket.send_bytes(message)
                    else:
                        await client.websocket.send_json(message)
            except Exception as e:
                logger.error(f"Failed to send message to {client.user_id}: {e}")
    
    def get_connected_users(self, document_id: str) -> list[Dict[str, Any]]:
        """Get list of users connected to a document."""
        if document_id not in self._connections:
            return []
        
        return [
            {
                "user_id": client.user_id,
                "connected_at": client.connected_at.isoformat(),
                "awareness": client.awareness_state,
            }
            for client in self._connections[document_id]
        ]
    
    def get_connection_count(self, document_id: str) -> int:
        """Get number of connections to a document."""
        return len(self._connections.get(document_id, set()))


# Global connection manager
manager = ConnectionManager()


async def handle_sync_message(
    client: ConnectedClient,
    message: dict,
    sync_service: SyncService,
    document_service: DocumentService,
):
    """Handle incoming sync messages."""
    msg_type = message.get("type")
    data = message.get("data")
    
    if msg_type == "sync":
        # Client requesting initial sync
        # data contains state vector
        try:
            state_vector = bytes(data) if data else None
            
            # Get updates since client's state
            updates = await sync_service.get_updates_for_client(
                client.document_id,
                state_vector,
            )
            
            if updates:
                await client.websocket.send_bytes(updates)
            
            await client.websocket.send_json({
                "type": "sync",
                "status": "complete",
            })
        except Exception as e:
            logger.error(f"Sync error: {e}")
            await client.websocket.send_json({
                "type": "error",
                "message": str(e),
            })
    
    elif msg_type == "awareness":
        # Client awareness update (cursor position, etc.)
        client.awareness_state = data
        
        # Broadcast to other clients
        await manager.broadcast_to_document(
            client.document_id,
            {
                "type": "awareness",
                "user_id": client.user_id,
                "data": data,
            },
            exclude_user=client.user_id,
        )
    
    elif msg_type == "ping":
        await client.websocket.send_json({"type": "pong"})
    
    else:
        logger.warning(f"Unknown message type: {msg_type}")


async def handle_binary_message(
    client: ConnectedClient,
    data: bytes,
    sync_service: SyncService,
):
    """Handle binary Yjs update messages."""
    try:
        # Store the update
        await sync_service.apply_update(
            client.document_id,
            data,
            client.user_id,
        )
        
        # Broadcast to other clients
        await manager.broadcast_to_document(
            client.document_id,
            data,
            exclude_user=client.user_id,
        )
        
        # Send acknowledgment
        await client.websocket.send_json({
            "type": "ack",
            "timestamp": datetime.utcnow().isoformat(),
        })
        
        client.last_activity = datetime.utcnow()
    except Exception as e:
        logger.error(f"Failed to handle update: {e}")
        await client.websocket.send_json({
            "type": "error",
            "message": f"Failed to apply update: {str(e)}",
        })


async def websocket_sync_endpoint(
    websocket: WebSocket,
    document_id: str = Query(..., alias="documentId"),
    token: str = Query(...),
):
    """WebSocket endpoint for document synchronization."""
    # Verify authentication
    try:
        user_id = verify_token(token)
    except Exception as e:
        await websocket.close(code=4001, reason="Invalid token")
        return
    
    # Check document access
    document_service = DocumentService()
    try:
        has_access = await document_service.check_access(document_id, user_id)
        if not has_access:
            await websocket.close(code=4003, reason="Access denied")
            return
    except Exception as e:
        await websocket.close(code=4004, reason="Document not found")
        return
    
    # Connect client
    client = await manager.connect(websocket, document_id, user_id)
    sync_service = SyncService()
    
    try:
        # Send initial connection info
        connected_users = manager.get_connected_users(document_id)
        await websocket.send_json({
            "type": "connected",
            "users": connected_users,
        })
        
        # Handle messages
        while True:
            try:
                message = await websocket.receive()
                
                if message["type"] == "websocket.disconnect":
                    break
                
                if "bytes" in message:
                    # Binary Yjs update
                    await handle_binary_message(
                        client,
                        message["bytes"],
                        sync_service,
                    )
                elif "text" in message:
                    # JSON message
                    data = json.loads(message["text"])
                    await handle_sync_message(
                        client,
                        data,
                        sync_service,
                        document_service,
                    )
            except WebSocketDisconnect:
                break
            except json.JSONDecodeError as e:
                logger.error(f"Invalid JSON: {e}")
                await websocket.send_json({
                    "type": "error",
                    "message": "Invalid JSON",
                })
            except Exception as e:
                logger.error(f"Message handling error: {e}")
    finally:
        await manager.disconnect(client)
        
        # Notify others about disconnection
        await manager.broadcast_to_document(
            document_id,
            {
                "type": "user_left",
                "user_id": user_id,
            },
        )
