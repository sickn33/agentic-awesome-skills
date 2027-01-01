# unity-scriptableobjects

### 3. Create assets from editor code

Put this in an `Editor` folder. Run it from the menu, from the Unity CLI with
`unity command script eval --code 'WeaponAssets.CreateDefaults();'`, or in batch mode with
`-executeMethod WeaponAssets.CreateDefaults`.

```csharp
using UnityEditor;
using UnityEngine;

public static class WeaponAssets
{
    [MenuItem("Tools/Create Default Weapons")]
    public static void CreateDefaults()
    {
        if (!AssetDatabase.IsValidFolder("Assets/Data"))
            AssetDatabase.CreateFolder("Assets", "Data");

        const string path = "Assets/Data/Pistol.asset";
        if (!AssetDatabase.IsValidFolder("Assets/Data") || System.IO.File.Exists(path) ||
            System.IO.File.Exists(path + ".meta") || AssetDatabase.LoadMainAssetAtPath(path))
        {
            Debug.LogWarning("Cannot safely create the default asset. Check the folder and existing files.");
            return;
        }
        var pistol = ScriptableObject.CreateInstance<WeaponData>();
        pistol.displayName = "Pistol";
        pistol.damage = 10;
        AssetDatabase.CreateAsset(pistol, path);   // writes .asset and .meta
        AssetDatabase.SaveAssetIfDirty(pistol);
    }
}
```

To change an existing asset from editor code, load it with
`AssetDatabase.LoadAssetAtPath<WeaponData>(path)`, set the fields, call
`EditorUtility.SetDirty(asset)` and then `AssetDatabase.SaveAssetIfDirty(asset)`; without `SetDirty` the
change is lost on the next reload.

## Verify

- **No Editor needed:** with text serialization, each `.asset` has a `MonoBehaviour:` document
  with `m_Script: {fileID: 11500000, guid: ..., type: 3}`, `m_Name`, and one line per
  serialized field (`damage: 10`). Match each `m_Script` GUID to exactly one script metadata file and verify its class. Use the Inspector for binary assets.
- **Unity CLI with a ready Editor:** read the loaded value back:
  `unity command script eval --code 'return AssetDatabase.LoadAssetAtPath<WeaponData>("Assets/Data/Pistol.asset").damage;'`
- **Tests:** an EditMode test can load the asset with `AssetDatabase.LoadAssetAtPath` and
  assert its values, or exercise an event channel with `ScriptableObject.CreateInstance`
  (setup in `unity-csharp-scripting`).
- **Play-mode reset.** On a test copy, record the serialized fields. Enter and leave
  Play mode twice, exercise the feature each time and compare with the starting values.
  Check for duplicate event delivery when domain reload is disabled.

## Gotchas

- **Values changed after leaving Play mode.** Play-mode edits to an SO asset persist in the
  Editor (not across launches of a build). Keep mutable state in `[NonSerialized]` fields and
  reset it.
- **The `OnEnable` reset stopped working.** With Reload Domain off (the default for new
  projects from Unity 6.6, and in 6.7 also for projects made with `-createProject` or from a
  script), loaded SOs are not recreated on Play, so `OnEnable` does not run. Also reset on
  `EditorApplication.playModeStateChanged` (pattern 2) or from a static
  `[RuntimeInitializeOnLoadMethod(RuntimeInitializeLoadType.SubsystemRegistration)]` method.
- **Renaming a field wipes the data in every asset.** Add
  `[UnityEngine.Serialization.FormerlySerializedAs("oldName")]` when you rename.
- **"The associated script can not be loaded" on an asset.** The class name differs from the
  file name, the script has a compile error, or the script's `.meta` GUID changed.
- **Expecting per-object state.** Two enemies referencing one SO share its values. Keep
  current HP on the MonoBehaviour.
- **Missing in a build, fine in the Editor.** Nothing included in the build references the
  asset, so it was stripped. Reference it from a scene or a referenced asset, or load it
  through `Resources` or Addressables.
- **No `Update`.** SOs get `Awake`, `OnEnable`, `OnDisable`, `OnDestroy`, and in the Editor
  `OnValidate` and `Reset`; no frame callbacks.
- **Leaking `CreateInstance` objects.** Runtime-created instances are Unity objects; `Destroy`
  them when done.

## References

- Read `references/event-channels.md` when adding an event channel (a `GameEvent` SO with
  listeners, typed payloads) or a runtime set that replaces `FindObjectsByType` scans.

## Related skills

- `unity-csharp-scripting`: the MonoBehaviours that use these assets and their tests.
- `save-systems`: writing progress to disk.
- `card-game`, `rpg`, `survival-crafting`: genres built on SO data.

## Version notes

Last verified: 2026-11-11, against Unity 6000.3.28f1. On 2026-12-16 the Play mode default
was checked against the Unity 6.6 and 6.7 manuals and the 6000.7.0f1 release notes, and the
APIs named here against the 6000.7.0f1 C# reference source. No Unity Editor was run.

- Manual: "ScriptableObject" and "Enter Play mode with domain reload disabled"
  (https://docs.unity.com/en-us/engine/6000.3/manual), Scripting API `ScriptableObject`,
  `CreateAssetMenuAttribute`, `AssetDatabase.CreateAsset`, `EditorUtility.SetDirty`,
  `Serialization.FormerlySerializedAsAttribute`.
- `script eval` is a `com.unity.pipeline` command, checked against 1.0.1:
  https://docs.unity3d.com/Packages/com.unity.pipeline@1.0/manual/index.html
