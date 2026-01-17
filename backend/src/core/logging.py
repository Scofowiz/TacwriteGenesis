"""
Comprehensive Logging Configuration - T216

Structured logging with multiple outputs, log rotation, and context tracking.
"""

import os
import sys
import json
import logging
import traceback
from datetime import datetime
from typing import Optional, Dict, Any
from pathlib import Path
from logging.handlers import RotatingFileHandler, TimedRotatingFileHandler
from contextvars import ContextVar
from functools import wraps
import uuid

# Context variables for request tracking
request_id_var: ContextVar[str] = ContextVar('request_id', default='')
user_id_var: ContextVar[str] = ContextVar('user_id', default='')


class StructuredFormatter(logging.Formatter):
    """JSON formatter for structured logging."""
    
    def format(self, record: logging.LogRecord) -> str:
        log_data = {
            'timestamp': datetime.utcnow().isoformat() + 'Z',
            'level': record.levelname,
            'logger': record.name,
            'message': record.getMessage(),
            'module': record.module,
            'function': record.funcName,
            'line': record.lineno,
        }
        
        # Add context
        request_id = request_id_var.get()
        user_id = user_id_var.get()
        
        if request_id:
            log_data['request_id'] = request_id
        if user_id:
            log_data['user_id'] = user_id
        
        # Add extra fields
        if hasattr(record, 'extra_data'):
            log_data['data'] = record.extra_data
        
        # Add exception info
        if record.exc_info:
            log_data['exception'] = {
                'type': record.exc_info[0].__name__ if record.exc_info[0] else None,
                'message': str(record.exc_info[1]) if record.exc_info[1] else None,
                'traceback': traceback.format_exception(*record.exc_info)
            }
        
        return json.dumps(log_data, default=str)


class ColoredFormatter(logging.Formatter):
    """Colored console formatter for development."""
    
    COLORS = {
        'DEBUG': '\033[36m',    # Cyan
        'INFO': '\033[32m',     # Green
        'WARNING': '\033[33m',  # Yellow
        'ERROR': '\033[31m',    # Red
        'CRITICAL': '\033[35m', # Magenta
    }
    RESET = '\033[0m'
    
    def format(self, record: logging.LogRecord) -> str:
        color = self.COLORS.get(record.levelname, self.RESET)
        
        # Format timestamp
        timestamp = datetime.now().strftime('%H:%M:%S')
        
        # Build message
        parts = [
            f"{color}{timestamp}{self.RESET}",
            f"{color}{record.levelname:8}{self.RESET}",
            f"\033[90m{record.name}\033[0m",
            record.getMessage()
        ]
        
        # Add request context
        request_id = request_id_var.get()
        if request_id:
            parts.insert(1, f"\033[90m[{request_id[:8]}]\033[0m")
        
        message = ' '.join(parts)
        
        # Add exception if present
        if record.exc_info:
            message += '\n' + ''.join(traceback.format_exception(*record.exc_info))
        
        return message


class ContextLogger(logging.LoggerAdapter):
    """Logger adapter that automatically includes context."""
    
    def process(self, msg: str, kwargs: Dict[str, Any]) -> tuple:
        extra = kwargs.get('extra', {})
        
        # Add context variables
        extra['request_id'] = request_id_var.get()
        extra['user_id'] = user_id_var.get()
        
        kwargs['extra'] = extra
        return msg, kwargs
    
    def with_data(self, **data) -> 'ContextLogger':
        """Create a child logger with additional data."""
        class DataLogger(ContextLogger):
            def __init__(self, logger, extra_data):
                super().__init__(logger.logger, logger.extra)
                self._extra_data = extra_data
            
            def process(self, msg, kwargs):
                msg, kwargs = super().process(msg, kwargs)
                if 'extra' not in kwargs:
                    kwargs['extra'] = {}
                kwargs['extra']['extra_data'] = self._extra_data
                return msg, kwargs
        
        return DataLogger(self, data)


def setup_logging(
    app_name: str = 'tacwrite',
    log_level: str = 'INFO',
    log_dir: Optional[str] = None,
    enable_console: bool = True,
    enable_file: bool = True,
    enable_json: bool = False,
    max_bytes: int = 10 * 1024 * 1024,  # 10MB
    backup_count: int = 5
) -> logging.Logger:
    """
    Set up comprehensive logging configuration.
    
    Args:
        app_name: Application name for logger
        log_level: Minimum log level
        log_dir: Directory for log files
        enable_console: Enable console output
        enable_file: Enable file output
        enable_json: Use JSON formatting (for production)
        max_bytes: Max size per log file
        backup_count: Number of backup files to keep
        
    Returns:
        Configured root logger
    """
    # Get or create logger
    logger = logging.getLogger(app_name)
    logger.setLevel(getattr(logging, log_level.upper()))
    
    # Clear existing handlers
    logger.handlers.clear()
    
    # Console handler
    if enable_console:
        console_handler = logging.StreamHandler(sys.stdout)
        console_handler.setLevel(logging.DEBUG)
        
        if enable_json:
            console_handler.setFormatter(StructuredFormatter())
        else:
            console_handler.setFormatter(ColoredFormatter())
        
        logger.addHandler(console_handler)
    
    # File handlers
    if enable_file and log_dir:
        log_path = Path(log_dir)
        log_path.mkdir(parents=True, exist_ok=True)
        
        # Main log file with rotation
        main_handler = RotatingFileHandler(
            log_path / f'{app_name}.log',
            maxBytes=max_bytes,
            backupCount=backup_count
        )
        main_handler.setLevel(logging.DEBUG)
        main_handler.setFormatter(StructuredFormatter())
        logger.addHandler(main_handler)
        
        # Error log file
        error_handler = RotatingFileHandler(
            log_path / f'{app_name}.error.log',
            maxBytes=max_bytes,
            backupCount=backup_count
        )
        error_handler.setLevel(logging.ERROR)
        error_handler.setFormatter(StructuredFormatter())
        logger.addHandler(error_handler)
        
        # Daily rotating log for archival
        daily_handler = TimedRotatingFileHandler(
            log_path / f'{app_name}.daily.log',
            when='midnight',
            interval=1,
            backupCount=30  # Keep 30 days
        )
        daily_handler.setLevel(logging.INFO)
        daily_handler.setFormatter(StructuredFormatter())
        logger.addHandler(daily_handler)
    
    # Prevent propagation to root logger
    logger.propagate = False
    
    return logger


def get_logger(name: str) -> ContextLogger:
    """Get a context-aware logger for a module."""
    logger = logging.getLogger(f'tacwrite.{name}')
    return ContextLogger(logger, {})


def log_request(func):
    """Decorator to log API requests with timing."""
    @wraps(func)
    async def wrapper(*args, **kwargs):
        logger = get_logger('api')
        
        # Generate request ID
        request_id = str(uuid.uuid4())
        request_id_var.set(request_id)
        
        start_time = datetime.utcnow()
        
        try:
            result = await func(*args, **kwargs)
            
            duration_ms = (datetime.utcnow() - start_time).total_seconds() * 1000
            logger.with_data(
                duration_ms=duration_ms,
                status='success'
            ).info(f'{func.__name__} completed')
            
            return result
            
        except Exception as e:
            duration_ms = (datetime.utcnow() - start_time).total_seconds() * 1000
            logger.with_data(
                duration_ms=duration_ms,
                status='error',
                error_type=type(e).__name__
            ).exception(f'{func.__name__} failed')
            raise
    
    return wrapper


def set_user_context(user_id: str):
    """Set user ID in logging context."""
    user_id_var.set(user_id)


def set_request_context(request_id: str):
    """Set request ID in logging context."""
    request_id_var.set(request_id)


# Performance logging
class PerformanceLogger:
    """Log performance metrics for operations."""
    
    def __init__(self, operation: str, logger: Optional[ContextLogger] = None):
        self.operation = operation
        self.logger = logger or get_logger('performance')
        self.start_time: Optional[datetime] = None
        self.checkpoints: list = []
    
    def __enter__(self):
        self.start_time = datetime.utcnow()
        return self
    
    def __exit__(self, exc_type, exc_val, exc_tb):
        duration_ms = (datetime.utcnow() - self.start_time).total_seconds() * 1000
        
        self.logger.with_data(
            operation=self.operation,
            duration_ms=duration_ms,
            checkpoints=self.checkpoints,
            success=exc_type is None
        ).info(f'Performance: {self.operation}')
    
    def checkpoint(self, name: str):
        """Record a checkpoint within the operation."""
        if self.start_time:
            elapsed = (datetime.utcnow() - self.start_time).total_seconds() * 1000
            self.checkpoints.append({
                'name': name,
                'elapsed_ms': elapsed
            })


# Initialize default logger
_default_logger: Optional[logging.Logger] = None


def init_logging():
    """Initialize logging with environment-based configuration."""
    global _default_logger
    
    env = os.environ.get('TACWRITE_ENV', 'development')
    log_level = os.environ.get('LOG_LEVEL', 'DEBUG' if env == 'development' else 'INFO')
    log_dir = os.environ.get('LOG_DIR', './logs')
    
    _default_logger = setup_logging(
        app_name='tacwrite',
        log_level=log_level,
        log_dir=log_dir,
        enable_console=True,
        enable_file=env != 'development',
        enable_json=env == 'production'
    )
    
    return _default_logger
