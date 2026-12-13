"""Compatibility entry for existing specialist commands. New work uses semantic_review.py."""
from semantic_review import DIGESTS, infer, main, verify

if __name__ == '__main__':
    raise SystemExit(main(specialist_only=True))
