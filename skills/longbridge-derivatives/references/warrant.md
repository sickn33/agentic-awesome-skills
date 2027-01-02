# warrant

See: `longbridge warrant --help`

Subcommands: `quote`, `list`, `issuers`

## Notes

- This example covers HK-listed warrants. Check the specific listing and underlying separately. [HKEX lists eligible overseas underlyings](https://www.hkex.com.hk/Global/Exchange/FAQ/Products/Securities/DW?sc_lang=en).
- `warrant <UNDERLYING>`: list of warrants for an underlying
- `warrant quote <WARRANT>`: quote rows (leverage, IV, premium, etc.)
- `warrant issuers`: directory of HK warrant issuers
