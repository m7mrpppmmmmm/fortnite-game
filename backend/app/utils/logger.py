import logging
import os
import sys
from logging import Logger

from app.config import settings


def setup_logger(name: str) -> Logger:
    logger = logging.getLogger(name)
    logger.setLevel(logging.DEBUG if settings.DEBUG else logging.INFO)

    # Avoid adding multiple handlers if called multiple times
    if logger.handlers:
        return logger

    formatter = logging.Formatter(
        "[%(asctime)s] %(levelname)s [%(name)s.%(funcName)s:%(lineno)d] %(message)s"
    )

    # Console handler
    ch = logging.StreamHandler(sys.stdout)
    ch.setLevel(logging.DEBUG if settings.DEBUG else logging.INFO)
    ch.setFormatter(formatter)
    logger.addHandler(ch)

    # File handler
    logs_dir = os.path.join(os.getcwd(), 'backend', 'logs')
    os.makedirs(logs_dir, exist_ok=True)
    fh = logging.FileHandler(os.path.join(logs_dir, 'app.log'))
    fh.setLevel(logging.DEBUG if settings.DEBUG else logging.INFO)
    fh.setFormatter(formatter)
    logger.addHandler(fh)

    return logger


logger = setup_logger('game_server')
