"""Windows compatibility shim for genlayer-test direct mode.

The installed gltest 0.29.2 loader unlinks an open temporary file immediately
after dup2(), which Windows correctly rejects. Keep its encoded message files
inside this repository's ignored `.gltest-tmp` directory for the test process.
No contract behavior is changed.
"""

import os
import tempfile
from pathlib import Path

from gltest.direct import loader


def _windows_message_injector(vm):
    from genlayer.py import calldata
    from genlayer.py.types import Address

    sender = Address(vm.sender) if isinstance(vm.sender, bytes) else vm.sender
    contract = Address(vm._contract_address) if isinstance(vm._contract_address, bytes) else vm._contract_address
    origin = Address(vm.origin) if isinstance(vm.origin, bytes) else vm.origin
    payload = calldata.encode(
        {
            "contract_address": contract,
            "sender_address": sender,
            "origin_address": origin,
            "stack": [],
            "value": vm._value,
            "datetime": vm._datetime,
            "is_init": False,
            "chain_id": vm._chain_id,
            "entry_kind": 0,
            "entry_data": b"",
            "entry_stage_data": None,
        }
    )
    temp_root = Path(__file__).resolve().parents[1] / ".gltest-tmp"
    temp_root.mkdir(exist_ok=True)
    fd, _path = tempfile.mkstemp(dir=temp_root)
    os.write(fd, payload)
    os.lseek(fd, 0, os.SEEK_SET)
    vm._original_stdin_fd = os.dup(0)
    os.dup2(fd, 0)
    os.close(fd)


loader._inject_message_to_fd0 = _windows_message_injector
