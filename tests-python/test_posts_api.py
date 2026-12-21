"""Contrato de la API de posts probado desde afuera, como lo haría cualquier cliente HTTP."""

import uuid
from datetime import datetime
from typing import Any

import pytest

from api_client import ApiClient


def error_body(code: str, message: str) -> dict[str, Any]:
    """El formato de error de la API."""
    return {"error": {"code": code, "message": message}}


def unique(label: str) -> str:
    """Un texto que ningún otro post usa: la API rechaza nombres y descripciones repetidos."""
    return f"{label} {uuid.uuid4().hex[:8]}"


def parse_date(value: str) -> datetime:
    """Una fecha ISO 8601 de la API, como datetime con zona horaria."""
    return datetime.fromisoformat(value)


class TestListPosts:
    def test_returns_200_with_a_json_list(
        self, api: ApiClient, created_post: dict[str, Any]
    ) -> None:
        response = api.get("/api/posts")

        assert response.status_code == 200
        assert response.headers["Content-Type"].startswith("application/json")
        assert created_post in response.json()

    def test_posts_are_ordered_by_creation_and_have_the_expected_fields(
        self, api: ApiClient
    ) -> None:
        posts = api.get("/api/posts").json()

        order = [(parse_date(post["createdAt"]), post["id"]) for post in posts]
        assert order == sorted(order)
        for post in posts:
            assert set(post) == {"id", "nombre", "descripcion", "createdAt"}
            assert isinstance(post["id"], int)
            assert isinstance(post["nombre"], str)
            assert isinstance(post["descripcion"], str)
            assert parse_date(post["createdAt"]).tzinfo is not None


class TestCreatePost:
    def test_returns_201_with_the_created_post_trimmed(self, api: ApiClient) -> None:
        nombre, descripcion = unique("Python"), unique("Desde pytest")
        response = api.post(
            "/api/posts",
            json={"nombre": f"  {nombre}  ", "descripcion": f" {descripcion} "},
        )

        assert response.status_code == 201
        post = response.json()
        assert post["nombre"] == nombre
        assert post["descripcion"] == descripcion
        assert isinstance(post["id"], int)
        assert parse_date(post["createdAt"]).tzinfo is not None
        api.delete(f"/api/posts/{post['id']}")

    @pytest.mark.parametrize("length", [1, 100], ids=["minimo", "maximo"])
    def test_accepts_names_within_the_limits(self, api: ApiClient, length: int) -> None:
        nombre = (uuid.uuid4().hex * 4)[:length]
        response = api.post(
            "/api/posts", json={"nombre": nombre, "descripcion": unique("Límite")}
        )

        assert response.status_code == 201
        api.delete(f"/api/posts/{response.json()['id']}")

    @pytest.mark.parametrize(
        ("payload", "message"),
        [
            ({"descripcion": "x"}, "El campo nombre es obligatorio."),
            ({"nombre": None, "descripcion": "x"}, "El campo nombre es obligatorio."),
            ({"nombre": " \t ", "descripcion": "x"}, "El campo nombre es obligatorio."),
            ({"nombre": 123, "descripcion": "x"}, "El campo nombre debe ser texto."),
            (
                {"nombre": "n" * 101, "descripcion": "x"},
                "El campo nombre no puede superar los 100 caracteres.",
            ),
            ({"nombre": "x"}, "El campo descripción es obligatorio."),
            (
                {"nombre": "x", "descripcion": "d" * 501},
                "El campo descripción no puede superar los 500 caracteres.",
            ),
        ],
        ids=[
            "sin-nombre",
            "nombre-null",
            "nombre-en-blanco",
            "nombre-numero",
            "nombre-101",
            "sin-descripcion",
            "descripcion-501",
        ],
    )
    def test_rejects_invalid_data_with_400(
        self, api: ApiClient, payload: dict[str, Any], message: str
    ) -> None:
        response = api.post("/api/posts", json=payload)

        assert response.status_code == 400
        assert response.json() == error_body("VALIDATION_ERROR", message)

    def test_rejects_a_repeated_name_with_409(
        self, api: ApiClient, created_post: dict[str, Any]
    ) -> None:
        repeated = f"  {created_post['nombre'].upper()}  "
        response = api.post(
            "/api/posts", json={"nombre": repeated, "descripcion": unique("Otra")}
        )

        assert response.status_code == 409
        assert response.json() == error_body(
            "CONFLICT", "Ya existe un post con ese nombre."
        )

    def test_rejects_a_repeated_description_with_409(
        self, api: ApiClient, created_post: dict[str, Any]
    ) -> None:
        response = api.post(
            "/api/posts",
            json={"nombre": unique("Otro"), "descripcion": created_post["descripcion"]},
        )

        assert response.status_code == 409
        assert response.json() == error_body(
            "CONFLICT", "Ya existe un post con esa descripción."
        )

    def test_rejects_malformed_json_with_400(self, api: ApiClient) -> None:
        response = api.post(
            "/api/posts",
            data='{"nombre": ',
            headers={"Content-Type": "application/json"},
        )

        assert response.status_code == 400
        assert response.json() == error_body(
            "VALIDATION_ERROR", "El cuerpo de la petición no es válido."
        )


class TestDeletePost:
    def test_returns_the_deleted_post_and_then_404(
        self, api: ApiClient, created_post: dict[str, Any]
    ) -> None:
        path = f"/api/posts/{created_post['id']}"

        first = api.delete(path)
        second = api.delete(path)

        assert first.status_code == 200
        deleted = first.json()
        assert {key: deleted[key] for key in created_post} == created_post
        assert parse_date(deleted["deletedAt"]) >= parse_date(created_post["createdAt"])
        assert second.status_code == 404
        assert second.json() == error_body("NOT_FOUND", "El post no existe.")

    def test_a_deleted_post_leaves_the_list_and_frees_its_name(
        self, api: ApiClient, created_post: dict[str, Any]
    ) -> None:
        api.delete(f"/api/posts/{created_post['id']}")

        listed = [post["id"] for post in api.get("/api/posts").json()]
        again = api.post(
            "/api/posts",
            json={
                "nombre": created_post["nombre"],
                "descripcion": created_post["descripcion"],
            },
        )

        assert created_post["id"] not in listed
        assert again.status_code == 201
        api.delete(f"/api/posts/{again.json()['id']}")

    @pytest.mark.parametrize("post_id", ["abc", "0", "-1", "1.5", "01", "2147483648"])
    def test_rejects_invalid_ids_with_400(self, api: ApiClient, post_id: str) -> None:
        response = api.delete(f"/api/posts/{post_id}")

        assert response.status_code == 400
        assert response.json() == error_body(
            "VALIDATION_ERROR", "El id debe ser un entero positivo."
        )


class TestGeneral:
    def test_unknown_route_returns_404(self, api: ApiClient) -> None:
        response = api.get("/api/no-existe")

        assert response.status_code == 404
        assert response.json() == error_body("NOT_FOUND", "La ruta no existe.")

    def test_health_reports_ok(self, api: ApiClient) -> None:
        response = api.get("/api/health")

        assert response.status_code == 200
        assert response.json() == {"status": "ok"}

    def test_does_not_reveal_the_server_technology(self, api: ApiClient) -> None:
        response = api.get("/api/posts")

        assert "X-Powered-By" not in response.headers
