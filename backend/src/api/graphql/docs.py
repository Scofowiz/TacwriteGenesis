"""
GraphQL API Documentation Generator - T230

Auto-generates API documentation from GraphQL schema.
"""

import strawberry
from strawberry.printer import print_schema
from typing import Optional, List, Dict, Any
from pathlib import Path
import json
import re


def generate_graphql_docs(schema: strawberry.Schema, output_path: str = None) -> str:
    """
    Generate comprehensive documentation from GraphQL schema.
    
    Args:
        schema: Strawberry GraphQL schema
        output_path: Optional path to write documentation
    
    Returns:
        Markdown documentation string
    """
    sdl = print_schema(schema)
    
    sections = []
    
    # Header
    sections.append("# TacWrite GraphQL API Documentation\n")
    sections.append("This documentation is auto-generated from the GraphQL schema.\n")
    sections.append("## Base URL\n")
    sections.append("```\nPOST /graphql\n```\n")
    sections.append("## Authentication\n")
    sections.append("All queries require a valid JWT token in the Authorization header:\n")
    sections.append("```\nAuthorization: Bearer <token>\n```\n")
    
    # Parse and document types
    sections.append("## Schema\n")
    sections.append("### Types\n")
    sections.append(_parse_types(sdl))
    
    sections.append("### Queries\n")
    sections.append(_parse_operations(sdl, "Query"))
    
    sections.append("### Mutations\n")
    sections.append(_parse_operations(sdl, "Mutation"))
    
    sections.append("### Subscriptions\n")
    sections.append(_parse_operations(sdl, "Subscription"))
    
    # Full SDL
    sections.append("## Full Schema (SDL)\n")
    sections.append("```graphql\n")
    sections.append(sdl)
    sections.append("\n```\n")
    
    docs = "\n".join(sections)
    
    if output_path:
        Path(output_path).write_text(docs)
    
    return docs


def _parse_types(sdl: str) -> str:
    """Parse and document GraphQL types."""
    lines = []
    
    # Find all type definitions (excluding Query, Mutation, Subscription)
    type_pattern = r'type (\w+)(?:\s+implements\s+\w+)?\s*\{([^}]+)\}'
    matches = re.findall(type_pattern, sdl, re.MULTILINE | re.DOTALL)
    
    for type_name, type_body in matches:
        if type_name in ('Query', 'Mutation', 'Subscription'):
            continue
        
        lines.append(f"#### {type_name}\n")
        lines.append("| Field | Type | Description |")
        lines.append("|-------|------|-------------|")
        
        # Parse fields
        field_pattern = r'(\w+)(?:\([^)]*\))?\s*:\s*([^\n]+)'
        fields = re.findall(field_pattern, type_body)
        
        for field_name, field_type in fields:
            field_type = field_type.strip()
            # Extract description from comments (if any)
            desc = ""
            lines.append(f"| `{field_name}` | `{field_type}` | {desc} |")
        
        lines.append("")
    
    # Find input types
    input_pattern = r'input (\w+)\s*\{([^}]+)\}'
    inputs = re.findall(input_pattern, sdl, re.MULTILINE | re.DOTALL)
    
    if inputs:
        lines.append("### Input Types\n")
        
        for input_name, input_body in inputs:
            lines.append(f"#### {input_name}\n")
            lines.append("| Field | Type | Required |")
            lines.append("|-------|------|----------|")
            
            field_pattern = r'(\w+)\s*:\s*([^\n]+)'
            fields = re.findall(field_pattern, input_body)
            
            for field_name, field_type in fields:
                field_type = field_type.strip()
                required = "Yes" if field_type.endswith("!") else "No"
                lines.append(f"| `{field_name}` | `{field_type}` | {required} |")
            
            lines.append("")
    
    # Find enums
    enum_pattern = r'enum (\w+)\s*\{([^}]+)\}'
    enums = re.findall(enum_pattern, sdl, re.MULTILINE | re.DOTALL)
    
    if enums:
        lines.append("### Enums\n")
        
        for enum_name, enum_body in enums:
            lines.append(f"#### {enum_name}\n")
            values = [v.strip() for v in enum_body.split('\n') if v.strip()]
            for value in values:
                lines.append(f"- `{value}`")
            lines.append("")
    
    return "\n".join(lines)


def _parse_operations(sdl: str, operation_type: str) -> str:
    """Parse and document queries/mutations/subscriptions."""
    lines = []
    
    # Find the operation type block
    pattern = rf'type {operation_type}\s*\{{([^}}]+)\}}'
    match = re.search(pattern, sdl, re.MULTILINE | re.DOTALL)
    
    if not match:
        lines.append(f"*No {operation_type.lower()}s defined*\n")
        return "\n".join(lines)
    
    operations_body = match.group(1)
    
    # Parse individual operations
    # Match: operationName(args): ReturnType
    op_pattern = r'(\w+)\(([^)]*)\)\s*:\s*([^\n]+)'
    operations = re.findall(op_pattern, operations_body)
    
    for op_name, args, return_type in operations:
        lines.append(f"#### `{op_name}`\n")
        lines.append(f"**Returns:** `{return_type.strip()}`\n")
        
        if args.strip():
            lines.append("**Arguments:**\n")
            lines.append("| Name | Type | Required |")
            lines.append("|------|------|----------|")
            
            # Parse arguments
            arg_pattern = r'(\w+)\s*:\s*([^,\n]+)'
            arg_matches = re.findall(arg_pattern, args)
            
            for arg_name, arg_type in arg_matches:
                arg_type = arg_type.strip()
                required = "Yes" if arg_type.endswith("!") else "No"
                lines.append(f"| `{arg_name}` | `{arg_type}` | {required} |")
            
            lines.append("")
        
        # Example
        lines.append("**Example:**\n")
        lines.append("```graphql")
        
        if operation_type == "Query":
            lines.append("query {")
        elif operation_type == "Mutation":
            lines.append("mutation {")
        else:
            lines.append("subscription {")
        
        if args.strip():
            arg_names = [m[0] for m in re.findall(r'(\w+)\s*:', args)]
            args_str = ", ".join([f'{a}: $value' for a in arg_names])
            lines.append(f"  {op_name}({args_str}) {{")
        else:
            lines.append(f"  {op_name} {{")
        
        lines.append("    # fields...")
        lines.append("  }")
        lines.append("}")
        lines.append("```\n")
    
    return "\n".join(lines)


def generate_openapi_from_graphql(schema: strawberry.Schema) -> Dict[str, Any]:
    """
    Generate OpenAPI-compatible documentation for GraphQL endpoint.
    
    This is useful for tools that expect REST-style documentation.
    """
    return {
        "openapi": "3.0.3",
        "info": {
            "title": "TacWrite GraphQL API",
            "version": "1.0.0",
            "description": "GraphQL API for TacWrite writing application"
        },
        "servers": [
            {"url": "/graphql", "description": "GraphQL endpoint"}
        ],
        "paths": {
            "/graphql": {
                "post": {
                    "summary": "GraphQL endpoint",
                    "description": "Execute GraphQL queries and mutations",
                    "operationId": "graphql",
                    "security": [{"bearerAuth": []}],
                    "requestBody": {
                        "required": True,
                        "content": {
                            "application/json": {
                                "schema": {
                                    "type": "object",
                                    "required": ["query"],
                                    "properties": {
                                        "query": {
                                            "type": "string",
                                            "description": "GraphQL query string"
                                        },
                                        "variables": {
                                            "type": "object",
                                            "description": "Query variables"
                                        },
                                        "operationName": {
                                            "type": "string",
                                            "description": "Operation name for multi-operation documents"
                                        }
                                    }
                                }
                            }
                        }
                    },
                    "responses": {
                        "200": {
                            "description": "GraphQL response",
                            "content": {
                                "application/json": {
                                    "schema": {
                                        "type": "object",
                                        "properties": {
                                            "data": {
                                                "type": "object",
                                                "description": "Query result data"
                                            },
                                            "errors": {
                                                "type": "array",
                                                "items": {
                                                    "type": "object",
                                                    "properties": {
                                                        "message": {"type": "string"},
                                                        "locations": {"type": "array"},
                                                        "path": {"type": "array"}
                                                    }
                                                }
                                            }
                                        }
                                    }
                                }
                            }
                        },
                        "401": {
                            "description": "Unauthorized"
                        },
                        "429": {
                            "description": "Rate limit exceeded"
                        }
                    }
                }
            }
        },
        "components": {
            "securitySchemes": {
                "bearerAuth": {
                    "type": "http",
                    "scheme": "bearer",
                    "bearerFormat": "JWT"
                }
            }
        }
    }


def export_schema_files(schema: strawberry.Schema, output_dir: str):
    """
    Export schema in multiple formats for documentation.
    
    Args:
        schema: Strawberry GraphQL schema
        output_dir: Directory to write files
    """
    output_path = Path(output_dir)
    output_path.mkdir(parents=True, exist_ok=True)
    
    # Export SDL
    sdl = print_schema(schema)
    (output_path / "schema.graphql").write_text(sdl)
    
    # Export Markdown docs
    docs = generate_graphql_docs(schema)
    (output_path / "API.md").write_text(docs)
    
    # Export OpenAPI
    openapi = generate_openapi_from_graphql(schema)
    (output_path / "openapi.json").write_text(json.dumps(openapi, indent=2))
    
    # Export introspection query result
    from strawberry.schema import execute_sync
    from graphql import get_introspection_query
    
    introspection_query = get_introspection_query()
    result = execute_sync(schema, introspection_query)
    
    if result.data:
        (output_path / "introspection.json").write_text(
            json.dumps(result.data, indent=2)
        )
    
    print(f"Schema documentation exported to {output_path}")


# CLI for generating docs
if __name__ == "__main__":
    import sys
    from src.api.graphql.schema import schema
    
    output = sys.argv[1] if len(sys.argv) > 1 else "./docs/api"
    export_schema_files(schema, output)
