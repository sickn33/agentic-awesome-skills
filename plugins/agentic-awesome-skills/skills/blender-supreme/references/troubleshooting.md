# Connection and troubleshooting

When asked to set up interactive mode, consult the [Blender MCP project](https://github.com/ahujasid/blender-mcp). Check version compatibility. Install addon.py through Blender's add-on preferences and enable it. Configure the MCP client with command uvx and argument blender-mcp if they match the chosen version. Press N in the viewport, select BlenderMCP and connect. Verify by reading actual scene names. Background execution works without the bridge.

| Symptom | Targeted check |
|---|---|
| Unresponsive bridge | Check whether another session holds the connection. Reconnect from the panel and test a read before retrying an edit. |
| Missing object | Check scene, collection, visibility, frame and post-script inventory. Verify the reopened file path. |
| Floating or overlapping parts | Revisit reference scale, centers, parent transforms and manifest dimensions. |
| Earlier changes disappear | Resume from the accepted save. Load one component at a time with a single small preview. |
| Black faces | Check orientation and negative scale. Correct normals on the affected surfaces. |
| Pink material | Locate missing images, relink them and pack them into the .blend file. Reopen the copy to verify. |
| Black frame | Test a known light. Check the active camera, whether it sits inside geometry, clipping and compositing. |
| Holes after a Boolean operation | Check solids and coincident surfaces. Try the Exact solver before beveling. |
| Incorrect scale | Compare scene and importer units, unapplied scale and duplicate conversions. |
| Stretching clothes | Repeat the failing pose after the local weight correction described in [modeling](modeling.md). |
