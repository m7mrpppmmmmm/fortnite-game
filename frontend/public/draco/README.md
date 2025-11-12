# Draco Decoder Files

This folder should contain Draco decoder files required by DRACOLoader for decompressing GLTF models compressed with Draco.

## Files to place here (from three.js examples):
- draco_decoder.js
- draco_decoder.wasm
- draco_wasm_wrapper.js

Set the decoder path in AssetLoader (`dracoLoader.setDecoderPath('/draco/')`).
