import bcrypt
import secrets
import logging

logger = logging.getLogger(__name__)


def hash_password(password: str) -> str:
    try:
        hashed = bcrypt.hashpw(password.encode('utf-8'), bcrypt.gensalt(rounds=12))
        return hashed.decode('utf-8')
    except Exception as e:
        logger.exception("Error hashing password: %s", e)
        raise


def verify_password(plain_password: str, hashed_password: str) -> bool:
    try:
        return bcrypt.checkpw(plain_password.encode('utf-8'), hashed_password.encode('utf-8'))
    except Exception as e:
        logger.exception("Error verifying password: %s", e)
        return False


def generate_random_password(length: int = 16) -> str:
    # token_urlsafe yields slightly longer strings; truncate for length
    return secrets.token_urlsafe(length)[:length]
