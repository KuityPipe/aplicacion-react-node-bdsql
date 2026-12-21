"""Cliente HTTP mínimo para los tests: URL base y timeout en cada petición."""

from typing import Any

import requests

# Sin timeout, requests puede esperar para siempre si la API se cuelga.
TIMEOUT_SECONDS = 5


class ApiClient:
    """Cliente mínimo: antepone la URL base y pone un timeout a cada petición."""

    def __init__(self, base_url: str, http: requests.Session) -> None:
        self.base_url = base_url
        self.http = http

    def get(self, path: str, **kwargs: Any) -> requests.Response:
        return self.http.get(self.base_url + path, timeout=TIMEOUT_SECONDS, **kwargs)

    def post(self, path: str, **kwargs: Any) -> requests.Response:
        return self.http.post(self.base_url + path, timeout=TIMEOUT_SECONDS, **kwargs)

    def delete(self, path: str, **kwargs: Any) -> requests.Response:
        return self.http.delete(self.base_url + path, timeout=TIMEOUT_SECONDS, **kwargs)
