#!/usr/bin/env python3
"""
Shopify GraphQL Utilities

Helper functions for common Shopify GraphQL operations.
Provides query templates, pagination helpers, and rate limit handling.

Usage:
    from shopify_graphql import ShopifyGraphQL

    client = ShopifyGraphQL(shop_domain, access_token)
    products = client.get_products(first=10)
"""

import os
import re
import time
import json
from typing import Dict, List, Optional, Any, Generator
from dataclasses import dataclass
from urllib.request import Request, build_opener, HTTPRedirectHandler
from urllib.error import HTTPError


# API Configuration
API_VERSION = "2027-01"
MAX_RETRIES = 3
RETRY_DELAY = 1.0  # seconds


@dataclass
class GraphQLResponse:
    """Container for GraphQL response data."""
    data: Optional[Dict[str, Any]] = None
    errors: Optional[List[Dict[str, Any]]] = None
    extensions: Optional[Dict[str, Any]] = None

    @property
    def is_success(self) -> bool:
        if self.errors not in (None, []) or not isinstance(self.data, dict) or not self.data:
            return False
        for result in self.data.values():
            if result is None or (isinstance(result, dict) and result.get("userErrors", []) != []):
                return False
        if "metafieldsSet" in self.data:
            payload = self.data["metafieldsSet"]
            return (isinstance(payload, dict) and payload.get("userErrors") == []
                    and isinstance(payload.get("metafields"), list) and bool(payload["metafields"])
                    and all(isinstance(item, dict) and item.get("id") for item in payload["metafields"]))
        return True

    @property
    def query_cost(self) -> Optional[int]:
        """Get the actual query cost from extensions."""
        if isinstance(self.extensions, dict) and isinstance(self.extensions.get("cost"), dict):
            return self.extensions['cost'].get('actualQueryCost')
        return None


class NoRedirect(HTTPRedirectHandler):
    def redirect_request(self, req, fp, code, msg, headers, newurl):
        raise ValueError("Credential-bearing redirects are refused")


class ShopifyGraphQL:
    """
    Shopify GraphQL API client with built-in utilities.

    Features:
    - Query templates for common operations
    - Automatic pagination
    - Rate limit handling with exponential backoff
    - Response parsing helpers
    """

    def __init__(self, shop_domain: str, access_token: str):
        """
        Initialize the GraphQL client.

        Args:
            shop_domain: Store domain (e.g., 'my-store.myshopify.com')
            access_token: Admin API access token
        """
        if not re.fullmatch(r"[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.myshopify\.com", shop_domain, re.ASCII):
            raise ValueError("Expected a bare lowercase store.myshopify.com domain")
        if not isinstance(access_token, str) or not re.fullmatch(r"[!-~]+", access_token):
            raise ValueError("Access token is missing or invalid")
        self.shop_domain = shop_domain
        self._opener = build_opener(NoRedirect())
        self.access_token = access_token
        self.base_url = f"https://{self.shop_domain}/admin/api/{API_VERSION}/graphql.json"

    def execute(self, query: str, variables: Optional[Dict] = None) -> GraphQLResponse:
        """
        Execute a GraphQL query/mutation.

        Args:
            query: GraphQL query string
            variables: Query variables

        Returns:
            GraphQLResponse object
        """
        payload = {"query": query}
        if variables:
            payload["variables"] = variables

        headers = {
            "Content-Type": "application/json",
            "X-Shopify-Access-Token": self.access_token
        }

        # Only explicit query operations qualify for automatic retries. No
        # operationName is sent, so a multi-operation document is invalid.
        retry_read = bool(re.match(r"\s*query\b", query))
        for attempt in range(MAX_RETRIES):
            try:
                request = Request(
                    self.base_url,
                    data=json.dumps(payload).encode('utf-8'),
                    headers=headers,
                    method='POST'
                )

                with self._opener.open(request, timeout=30) as response:
                    if response.headers.get("X-Shopify-API-Version") != API_VERSION:
                        raise ValueError("Unexpected API version. Reconcile any mutation before retrying.")
                    raw = response.read(8_000_001)
                    if len(raw) > 8_000_000:
                        raise ValueError("Response exceeds the size limit. Request a smaller page.")
                    result = json.loads(raw.decode("utf-8"))
                    if not isinstance(result, dict) or not ('data' in result or 'errors' in result):
                        raise ValueError("Invalid GraphQL response envelope")
                    return GraphQLResponse(
                        data=result.get('data'),
                        errors=result.get('errors'),
                        extensions=result.get('extensions')
                    )

            except HTTPError as e:
                if retry_read and e.code == 429 and attempt + 1 < MAX_RETRIES:
                    e.close()
                    delay = RETRY_DELAY * (2 ** attempt)
                    print(f"Rate limited. Retrying in {delay}s...")
                    time.sleep(delay)
                    continue
                raise
            except Exception:
                # A timeout/transport failure may follow a committed mutation.
                # Caller must reconcile server state before an explicit retry.
                raise

        return GraphQLResponse(errors=[{"message": "Max retries exceeded"}])

    # ==================== Query Templates ====================

    def get_products(
        self,
        first: int = 10,
        query: Optional[str] = None,
        after: Optional[str] = None
    ) -> GraphQLResponse:
        """
        Query products with pagination.

        Args:
            first: Number of products to fetch (max 250)
            query: Optional search query
            after: Cursor for pagination
        """
        if isinstance(first, bool) or not isinstance(first, int) or not 1 <= first <= 250:
            raise ValueError("first must be an integer in 1..250")
        gql = """
        query GetProducts($first: Int!, $query: String, $after: String) {
            products(first: $first, query: $query, after: $after) {
                edges {
                    node {
                        id
                        title
                        handle
                        status
                        totalInventory
                        variants(first: 5) {
                            edges {
                                node {
                                    id
                                    title
                                    price
                                    inventoryQuantity
                                    sku
                                }
                            }
                        }
                    }
                    cursor
                }
                pageInfo {
                    hasNextPage
                    endCursor
                }
            }
        }
        """
        return self.execute(gql, {"first": first, "query": query, "after": after})

    def get_orders(
        self,
        first: int = 10,
        query: Optional[str] = None,
        after: Optional[str] = None
    ) -> GraphQLResponse:
        """
        Query orders with pagination.

        Args:
            first: Number of orders to fetch (max 250)
            query: Optional search query (e.g., "financial_status:paid")
            after: Cursor for pagination
        """
        if isinstance(first, bool) or not isinstance(first, int) or not 1 <= first <= 250:
            raise ValueError("first must be an integer in 1..250")
        gql = """
        query GetOrders($first: Int!, $query: String, $after: String) {
            orders(first: $first, query: $query, after: $after) {
                edges {
                    node {
                        id
                        name
                        createdAt
                        displayFinancialStatus
                        displayFulfillmentStatus
                        totalPriceSet {
                            shopMoney { amount currencyCode }
                        }
                        lineItems(first: 5) {
                            edges {
                                node {
                                    title
                                    quantity
                                }
                            }
                        }
                    }
                    cursor
                }
                pageInfo {
                    hasNextPage
                    endCursor
                }
            }
        }
        """
        return self.execute(gql, {"first": first, "query": query, "after": after})

    def get_customers(
        self,
        first: int = 10,
        query: Optional[str] = None,
        after: Optional[str] = None
    ) -> GraphQLResponse:
        """
        Query customers with pagination.

        Args:
            first: Number of customers to fetch (max 250)
            query: Optional search query
            after: Cursor for pagination
        """
        if isinstance(first, bool) or not isinstance(first, int) or not 1 <= first <= 250:
            raise ValueError("first must be an integer in 1..250")
        gql = """
        query GetCustomers($first: Int!, $query: String, $after: String) {
            customers(first: $first, query: $query, after: $after) {
                edges {
                    node {
                        id
                        firstName
                        lastName
                        displayName
                        defaultEmailAddress {
                            emailAddress
                        }
                        numberOfOrders
                        amountSpent {
                            amount
                            currencyCode
                        }
                    }
                    cursor
                }
                pageInfo {
                    hasNextPage
                    endCursor
                }
            }
        }
        """
        return self.execute(gql, {"first": first, "query": query, "after": after})

    def set_metafields(self, metafields: List[Dict]) -> GraphQLResponse:
        """
        Set metafields on resources.

        Args:
            metafields: List of metafield inputs, each containing:
                - ownerId: Resource GID
                - namespace: Metafield namespace
                - key: Metafield key
                - value: Metafield value
                - type: Metafield type
        """
        gql = """
        mutation SetMetafields($metafields: [MetafieldsSetInput!]!) {
            metafieldsSet(metafields: $metafields) {
                metafields {
                    id
                    namespace
                    key
                    value
                }
                userErrors {
                    field
                    message
                }
            }
        }
        """
        return self.execute(gql, {"metafields": metafields})

    # ==================== Pagination Helpers ====================

    def paginate_products(
        self,
        batch_size: int = 50,
        query: Optional[str] = None
    ) -> Generator[Dict, None, None]:
        """
        Generator that yields all products with automatic pagination.

        Args:
            batch_size: Products per request (max 250)
            query: Optional search query

        Yields:
            Product dictionaries
        """
        yield from self._pages("products", self.get_products, batch_size, query)

    def paginate_orders(
        self,
        batch_size: int = 50,
        query: Optional[str] = None
    ) -> Generator[Dict, None, None]:
        """
        Generator that yields all orders with automatic pagination.

        Args:
            batch_size: Orders per request (max 250)
            query: Optional search query

        Yields:
            Order dictionaries
        """
        yield from self._pages("orders", self.get_orders, batch_size, query)

    @staticmethod
    def _pages(key, fetch, batch_size, query):
        cursor = None
        seen = set()
        while True:
            response = fetch(first=batch_size, query=query, after=cursor)
            if not response.is_success:
                raise RuntimeError("Pagination failed. Results are incomplete.")
            page = response.data.get(key)
            if not isinstance(page, dict) or not isinstance(page.get("edges"), list):
                raise RuntimeError("Missing connection or edges")
            info = page.get("pageInfo")
            if not isinstance(info, dict) or type(info.get("hasNextPage")) is not bool:
                raise RuntimeError("Invalid pageInfo")
            if info["hasNextPage"]:
                cursor = info.get("endCursor")
                if not page["edges"] or not isinstance(cursor, str) or not cursor.strip() or cursor in seen:
                    raise RuntimeError("Pagination cursor did not advance")
                seen.add(cursor)
            for edge in page["edges"]:
                if not isinstance(edge, dict) or not isinstance(edge.get("node"), dict):
                    raise RuntimeError("Invalid connection edge")
                yield edge["node"]
            if not info["hasNextPage"]:
                return


# ==================== Utility Functions ====================

def extract_id(gid: str) -> str:
    """
    Extract numeric ID from Shopify GID.

    Args:
        gid: Global ID (e.g., 'gid://shopify/Product/123')

    Returns:
        Numeric ID string (e.g., '123')
    """
    return gid.split('/')[-1] if gid else ''


def build_gid(resource_type: str, id: str) -> str:
    """
    Build Shopify GID from resource type and ID.

    Args:
        resource_type: Resource type (e.g., 'Product', 'Order')
        id: Numeric ID

    Returns:
        Global ID (e.g., 'gid://shopify/Product/123')
    """
    return f"gid://shopify/{resource_type}/{id}"


# ==================== Example Usage ====================

def main():
    """Example usage of ShopifyGraphQL client."""
    import os

    # Load from environment
    shop = os.environ.get('SHOP_DOMAIN', '')
    token = os.environ.get('SHOPIFY_ACCESS_TOKEN', '')

    if not shop or not token:
        raise SystemExit("Set the approved SHOP_DOMAIN and SHOPIFY_ACCESS_TOKEN first.")

    client = ShopifyGraphQL(shop, token)

    # Example: Get first 5 products
    print("Fetching products...")
    response = client.get_products(first=5)

    if response.is_success:
        products = response.data['products']['edges']
        print(f"Fetched {len(products)} products.")
        print(f"\nQuery cost: {response.query_cost}")
    else:
        raise SystemExit("Product query failed. Inspect redacted diagnostics.")


if __name__ == '__main__':
    main()
