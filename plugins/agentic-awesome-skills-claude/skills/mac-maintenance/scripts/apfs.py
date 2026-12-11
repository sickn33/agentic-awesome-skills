"""Darwin getattrlist metadata for duplicate files; unknown on unsupported volumes."""
import ctypes
import os
import struct
import sys

GET = getattr(ctypes.CDLL(None), "getattrlist", None) if sys.platform == "darwin" else None


def storage(path):
    if GET is None:
        return None
    # Darwin attrlist: bitmapcount, reserved and five uint32 attribute sets.
    attrs = struct.pack("=HH5I", 5, 0, 0, 0, 0, 0, 0x100 | 0x200)
    result = ctypes.create_string_buffer(20)
    if GET(os.fsencode(path), attrs, result, ctypes.c_size_t(20), 0x20 | 1):
        return None
    length, clone_id, flags = struct.unpack("=IQQ", result.raw)
    if length != 20:
        return None
    return dict(clone_id=clone_id, may_share_blocks=bool(flags & 1))
