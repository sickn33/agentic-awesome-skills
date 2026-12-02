import http.client
import importlib.util
import pathlib
import socket
import unittest
from email.message import Message
from unittest.mock import MagicMock, patch

SOURCE = pathlib.Path(__file__).resolve().parents[3] / (
    "skills/boring-marketing-find-local-clients/scripts/site_check.py"
)
SPEC = importlib.util.spec_from_file_location("site_check", SOURCE)
site_check = importlib.util.module_from_spec(SPEC)
SPEC.loader.exec_module(site_check)


def dns_record(address, port=443):
    family = socket.AF_INET6 if ":" in address else socket.AF_INET
    sockaddr = (address, port, 0, 0) if family == socket.AF_INET6 else (address, port)
    return (family, socket.SOCK_STREAM, socket.IPPROTO_TCP, "", sockaddr)


class PublicSiteCheckTests(unittest.TestCase):
    def test_refuses_any_non_public_address_before_connecting(self):
        for blocked in ("127.0.0.1", "10.0.0.1", "::ffff:127.0.0.1", "224.0.0.1"):
            with self.subTest(address=blocked):
                with patch.object(socket, "getaddrinfo", return_value=[
                    dns_record("93.184.216.34"), dns_record(blocked),
                ]), patch.object(socket, "create_connection") as connect:
                    with self.assertRaisesRegex(ValueError, "public addresses"):
                        site_check.PublicConnection("example.org", 443, True).connect()
                    connect.assert_not_called()

    def test_pins_public_address_and_validates_original_tls_hostname(self):
        with patch.object(socket, "getaddrinfo", return_value=[dns_record("93.184.216.34")]), \
                patch.object(socket, "create_connection") as connect, \
                patch.object(site_check.ssl, "create_default_context") as context:
            connection = site_check.PublicConnection("example.org", 443, True)
            connection.connect()
            connect.assert_called_once_with(("93.184.216.34", 443), 15)
            context.return_value.wrap_socket.assert_called_once_with(
                connect.return_value, server_hostname="example.org"
            )
            self.assertIs(connection.sock, context.return_value.wrap_socket.return_value)

    def test_checks_redirect_target_before_opening_public_socket(self):
        redirect = MagicMock(spec=http.client.HTTPResponse)
        redirect.__enter__.return_value = redirect
        redirect.status = 302
        redirect.headers = Message()
        redirect.headers["Location"] = "http://local.invalid/"
        with patch.object(socket, "getaddrinfo", return_value=[dns_record("127.0.0.1")]), \
                patch.object(socket, "create_connection") as connect, \
                patch.object(site_check.PublicConnection, "getresponse", return_value=redirect):
            def request(connection, *_args, **_kwargs):
                if connection.host == "local.invalid":
                    connection.connect()

            with patch.object(site_check.PublicConnection, "request", new=request):
                with self.assertRaisesRegex(ValueError, "public addresses"):
                    site_check.fetch_public_page("https://example.org")
            connect.assert_not_called()


if __name__ == "__main__":
    unittest.main()
