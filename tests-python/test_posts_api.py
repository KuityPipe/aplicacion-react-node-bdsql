"""Contrato de la API de posts probado desde afuera, como lo haría cualquier cliente HTTP."""

from typing import Any

import pytest

from api_client import ApiClient


def error_body(code: str, message: str) -> dict[str, Any]:
    """El formato de error de la API."""
    return {"error": {"code": code, "message": message}}


class TestListPosts:
    def test_returns_200_with_a_json_list(
        self, api: ApiClient, created_post: dict[str, Any]
    ) -> None:
        response = api.get("/api/posts")

        assert response.status_code == 200
        assert response.headers["Content-Type"].startswith("application/json")
        assert created_post in response.json()

    def test_posts_are_ordered_by_id_and_have_the_expected_fields(
        self, api: ApiClient
    ) -> None:
        posts = api.get("/api/posts").json()

        ids = [post["id"] for post in posts]
        assert ids == sorted(ids)
        for post in posts:
            assert set(post) == {"id", "nombre", "descripcion"}
            assert isinstance(post["id"], int)
            assert isinstance(post["nombre"], str)
            assert isinstance(post["descripcion"], str)


class TestCreatePost:
    def test_returns_201_with_the_created_post_trimmed(self, api: ApiClient) -> None:
        response = api.post(
            "/api/posts", json={"nombre": "  Python  ", "descripcion": " Desde pytest "}
        )

        assert response.status_code == 201
        post = response.json()
        assert post["nombre"] == "Python"
        assert post["descripcion"] == "Desde pytest"
        assert isinstance(post["id"], int)
        api.delete(f"/api/posts/{post['id']}")

    @pytest.mark.parametrize("length", [1, 100], ids=["minimo", "maximo"])
    def test_accepts_names_within_the_limits(self, api: ApiClient, length: int) -> None:
        response = api.post(
            "/api/posts", json={"nombre": "n" * length, "descripcion": "Límite"}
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
        assert first.json() == created_post
        assert second.status_code == 404
        assert second.json() == error_body("NOT_FOUND", "El post no existe.")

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
