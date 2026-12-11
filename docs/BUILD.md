# Build and test

## Full ArkTS build

Use DevEco Studio 26.0.0.865 or a compatible environment with HarmonyOS SDK 26.0.0.105 and API 26. Provide your own SDK and JBR path in `DEVECO_SDK_HOME` and `JAVA_HOME`. The snapshot does not include a machine-specific toolchain configuration.

```powershell
ohpm install --all
hvigorw clean --no-daemon --no-parallel
hvigorw assembleHap --mode module -p product=default -p module=entry@default -p buildMode=debug --no-daemon --no-parallel
```

The artifact path is `entry/build/default/outputs/default/entry-default-unsigned.hap`. No signing configuration is included. Keep signing material outside the repository.

## Independent protocol tests

```powershell
npm ci
npm test
```

The tests validate parser limits and malformed offers, connection state transitions and retry bounds, RPC reply correlation, SHA-256/HKDF vectors, v2 transcript binding, Curve25519 precomputation, and encrypted frame direction, counters, and replay rejection.

They do not prove a live desktop session. Real desktop interoperability, native-device random support, Relay, and larger UI workflows remain unverified.

