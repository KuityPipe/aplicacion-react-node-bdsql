"""Fixtures compartidas: un cliente de la API y un post de prueba que se borra solo."""

import os
import uuid
from collections.abc import Iterator
from typing import Any

import pytest
import requests

from api_client import ApiClient


@pytest.fixture(scope="session")
def api() -> Iterator[ApiClient]:
    """La API a probar: la de desarrollo por defecto, u otra con API_URL. Se comprueba una vez que responda."""
    base_url = os.environ.get("API_URL", "http://localhost:3000").rstrip("/")
    with requests.Session() as http:
        client = ApiClient(base_url, http)
        try:
            client.get("/api/health").raise_for_status()
        except requests.RequestException as error:
            pytest.exit(
                f"La API no responde en {base_url}. Levántala con npm run dev -w backend. Detalle: {error}",
                returncode=1,
            )
        yield client


@pytest.fixture
def created_post(api: ApiClient) -> Iterator[dict[str, Any]]:
    """Crea un post con nombre y descripción únicos y, al terminar el test, lo borra si sigue existiendo."""
    suffix = uuid.uuid4().hex[:8]
    payload = {
        "nombre": f"pytest {suffix}",
        "descripcion": f"Creado por pytest {suffix}",
    }
    response = api.post("/api/posts", json=payload)
    assert response.status_code == 201, response.text
    post: dict[str, Any] = response.json()
    yield post
    # Si el test ya lo borró, responde 404: también está bien.
    api.delete(f"/api/posts/{post['id']}")
