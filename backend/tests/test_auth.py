import pytest

from app.utils.password import hash_password, verify_password, generate_random_password
from app.utils.jwt import create_access_token, decode_access_token


def test_password_hash_and_verify():
    pw = "SuperSecret123!"
    h = hash_password(pw)
    assert h != pw
    assert verify_password(pw, h) is True
    assert verify_password("wrongpw", h) is False


def test_jwt_create_and_decode():
    data = {"user_id": 1, "username": "alice", "is_guest": False}
    token = create_access_token(data)
    td = decode_access_token(token)
    assert td.user_id == 1
    assert td.username == "alice"
    assert td.is_guest is False
