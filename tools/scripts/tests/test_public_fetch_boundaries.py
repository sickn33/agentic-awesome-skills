import http.client
import importlib.util
import pathlib
import socket
import tempfile
import unittest
from email.message import Message
from unittest.mock import MagicMock, patch

SOURCE = pathlib.Path(__file__).resolve().parents[3] / (
    "skills/boring-marketing-find-local-clients/scripts/site_check.py"
)
SPEC = importlib.util.spec_from_file_location("site_check", SOURCE)
site_check = importlib.util.module_from_spec(SPEC)
SPEC.loader.exec_module(site_check)


AD_LIBRARY_SOURCE = SOURCE.parents[2] / "boring-marketing-creative/scripts/ad_library.py"
AD_LIBRARY_SPEC = importlib.util.spec_from_file_location("ad_library", AD_LIBRARY_SOURCE)
ad_library = importlib.util.module_from_spec(AD_LIBRARY_SPEC)
AD_LIBRARY_SPEC.loader.exec_module(ad_library)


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
                        site_check.PublicConnection("example.org", 443).connect()
                    connect.assert_not_called()

    def test_pins_public_address_and_validates_original_tls_hostname(self):
        tls_version = site_check.ssl.TLSVersion
        for default_minimum, expected_minimum in (
            (tls_version.MINIMUM_SUPPORTED, tls_version.TLSv1_2),
            (tls_version.TLSv1_3, tls_version.TLSv1_3),
        ):
            with self.subTest(default_minimum=default_minimum), \
                    patch.object(socket, "getaddrinfo", return_value=[dns_record("93.184.216.34")]), \
                    patch.object(socket, "create_connection") as connect, \
                    patch.object(site_check.ssl, "create_default_context") as context:
                context.return_value.minimum_version = default_minimum
                connection = site_check.PublicConnection("example.org", 443)
                connection.connect()
                connect.assert_called_once_with(("93.184.216.34", 443), 15)
                self.assertEqual(context.return_value.minimum_version, expected_minimum)
                context.return_value.wrap_socket.assert_called_once_with(
                    connect.return_value, server_hostname="example.org"
                )
                self.assertIs(connection.sock, context.return_value.wrap_socket.return_value)

    def test_http_input_is_flagged_without_network(self):
        with patch.object(site_check, "fetch_public_page") as fetch:
            result = site_check.check("http://example.org", [])
        self.assertEqual(result["flags"], "no_https")
        self.assertFalse(result["https"])
        fetch.assert_not_called()

    def test_rejects_cleartext_redirect_before_opening_connection(self):
        redirect = MagicMock(spec=http.client.HTTPResponse)
        redirect.__enter__.return_value = redirect
        redirect.status = 302
        redirect.headers = Message()
        redirect.headers["Location"] = "http://example.org/"
        with patch.object(site_check, "PublicConnection") as connection:
            connection.return_value.getresponse.return_value = redirect
            with self.assertRaisesRegex(ValueError, "public HTTPS"):
                site_check.fetch_public_page("https://example.org/")
            connection.assert_called_once_with("example.org", 443)

    def test_checks_redirect_target_before_opening_public_socket(self):
        redirect = MagicMock(spec=http.client.HTTPResponse)
        redirect.__enter__.return_value = redirect
        redirect.status = 302
        redirect.headers = Message()
        redirect.headers["Location"] = "https://local.invalid/"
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


class AdLibraryMediaTests(unittest.TestCase):
    def test_firecrawl_error_reads_bounded_preview_and_closes_response(self):
        body = MagicMock(closed=False)
        body.read.return_value = b'x' * 1200
        error = ad_library.urllib.error.HTTPError('https://example.test', 503, 'unavailable', {}, body)
        opener = MagicMock()
        opener.open.side_effect = error
        with patch.object(ad_library.urllib.request, 'build_opener', return_value=opener):
            with self.assertRaisesRegex(ad_library.PullError, 'HTTP 503') as caught:
                ad_library.firecrawl_scrape('https://example.test', 'fixture-key')
        body.read.assert_called_once_with(1200)
        body.close.assert_called_once()
        self.assertTrue(str(caught.exception).endswith('x' * 300))

    def test_media_origin_and_id_checked_without_network(self):
        for url in (
            "file:///tmp/image.png", "http://scontent.fbcdn.net/image.jpg",
            "https://notfbcdn.net/image.jpg", "https://fbcdn.net.example.org/image.jpg",
        ):
            with self.subTest(url=url), patch.object(ad_library.urllib.request, "build_opener") as opener:
                self.assertFalse(ad_library.download(url, "unused.jpg"))
                opener.assert_not_called()
        self.assertTrue(ad_library.is_meta_media_url("https://scontent.fbcdn.net/image.jpg"))
        with tempfile.TemporaryDirectory() as output, patch.object(ad_library, "download") as download:
            records = [{"library_id": "../untrusted", "media_type": "image"}]
            self.assertEqual(ad_library.fetch_media(records, output), 1)
            self.assertEqual(records[0]["files"], {})
            download.assert_not_called()


if __name__ == "__main__":
    unittest.main()
