// Original parametric model recipes. Material names are reusable bindings.
const models={
  "optical-module": {
    "geometries": {
      "body": {
        "kind": "roundedBox",
        "args": [
          3.05,
          1.92,
          1.48,
          0.18,
          4
        ]
      },
      "front": {
        "kind": "roundedBox",
        "args": [
          2.84,
          1.72,
          0.16,
          0.065,
          4
        ]
      },
      "barrel": {
        "kind": "cylinder",
        "args": [
          0.73,
          0.35,
          64
        ]
      },
      "rim": {
        "kind": "torus",
        "args": [
          0.65,
          0.055,
          64,
          12
        ]
      },
      "lens": {
        "kind": "sphere",
        "args": [
          0.56,
          64,
          32
        ]
      },
      "button": {
        "kind": "roundedBox",
        "args": [
          0.42,
          0.16,
          0.36,
          0.065,
          4
        ]
      },
      "screw": {
        "kind": "cylinder",
        "args": [
          0.057,
          0.035,
          64
        ]
      },
      "slot": {
        "kind": "roundedBox",
        "args": [
          0.07,
          0.42,
          0.055,
          0.02,
          4
        ]
      },
      "foot": {
        "kind": "roundedBox",
        "args": [
          0.48,
          0.18,
          0.9,
          0.07,
          4
        ]
      }
    },
    "materials": {
      "body": {
        "baseColor": "#263b51",
        "metallic": 0.45,
        "roughness": 0.37,
        "emissive": 0
      },
      "face": {
        "baseColor": "#1b242e",
        "metallic": 0.2,
        "roughness": 0.46,
        "emissive": 0
      },
      "barrel": {
        "baseColor": "#a0aebd",
        "metallic": 0.83,
        "roughness": 0.29,
        "emissive": 0
      },
      "rim": {
        "baseColor": "#c4a16d",
        "metallic": 0.85,
        "roughness": 0.3,
        "emissive": 0
      },
      "lens": {
        "baseColor": "#16384a",
        "metallic": 0.65,
        "roughness": 0.15,
        "emissive": 0
      },
      "rubber": {
        "baseColor": "#11151c",
        "metallic": 0.05,
        "roughness": 0.76,
        "emissive": 0
      },
      "indicator": {
        "baseColor": "#5fb9bf",
        "metallic": 0.25,
        "roughness": 0.36,
        "emissive": 0.16
      }
    },
    "nodes": [
      {
        "id": "body",
        "geometry": "body",
        "material": "body",
        "transform": {}
      },
      {
        "id": "face",
        "geometry": "front",
        "material": "face",
        "transform": {
          "tz": 0.77
        }
      },
      {
        "id": "barrel",
        "geometry": "barrel",
        "material": "barrel",
        "transform": {
          "tx": 0.24,
          "tz": 0.99,
          "rx": 1.5707963267948966
        }
      },
      {
        "id": "rim",
        "geometry": "rim",
        "material": "rim",
        "transform": {
          "tx": 0.24,
          "tz": 1.19,
          "rx": 1.5707963267948966
        }
      },
      {
        "id": "lens",
        "geometry": "lens",
        "material": "lens",
        "transform": {
          "tx": 0.24,
          "tz": 1.18,
          "sz": 0.19
        }
      },
      {
        "id": "button",
        "geometry": "button",
        "material": "rim",
        "transform": {
          "tx": 0.78,
          "ty": 1.02
        }
      },
      {
        "id": "status",
        "geometry": "button",
        "material": "indicator",
        "transform": {
          "tx": -0.7,
          "ty": 0.98,
          "sx": 0.7,
          "sy": 0.5
        }
      },
      {
        "id": "screw-lb",
        "geometry": "screw",
        "material": "barrel",
        "transform": {
          "tx": -1.1,
          "ty": -0.65,
          "tz": 0.875,
          "rx": 1.5707963267948966
        }
      },
      {
        "id": "screw-lt",
        "geometry": "screw",
        "material": "barrel",
        "transform": {
          "tx": -1.1,
          "ty": 0.65,
          "tz": 0.875,
          "rx": 1.5707963267948966
        }
      },
      {
        "id": "screw-rb",
        "geometry": "screw",
        "material": "barrel",
        "transform": {
          "tx": 1.1,
          "ty": -0.65,
          "tz": 0.875,
          "rx": 1.5707963267948966
        }
      },
      {
        "id": "screw-rt",
        "geometry": "screw",
        "material": "barrel",
        "transform": {
          "tx": 1.1,
          "ty": 0.65,
          "tz": 0.875,
          "rx": 1.5707963267948966
        }
      },
      {
        "id": "vent-0",
        "geometry": "slot",
        "material": "barrel",
        "transform": {
          "tx": -1.03,
          "ty": 0,
          "tz": 0.875
        }
      },
      {
        "id": "vent-1",
        "geometry": "slot",
        "material": "barrel",
        "transform": {
          "tx": -0.935,
          "ty": 0,
          "tz": 0.875
        }
      },
      {
        "id": "vent-2",
        "geometry": "slot",
        "material": "barrel",
        "transform": {
          "tx": -0.8400000000000001,
          "ty": 0,
          "tz": 0.875
        }
      },
      {
        "id": "vent-3",
        "geometry": "slot",
        "material": "barrel",
        "transform": {
          "tx": -0.745,
          "ty": 0,
          "tz": 0.875
        }
      },
      {
        "id": "vent-4",
        "geometry": "slot",
        "material": "barrel",
        "transform": {
          "tx": -0.65,
          "ty": 0,
          "tz": 0.875
        }
      },
      {
        "id": "vent-5",
        "geometry": "slot",
        "material": "barrel",
        "transform": {
          "tx": -0.555,
          "ty": 0,
          "tz": 0.875
        }
      },
      {
        "id": "foot-0",
        "geometry": "foot",
        "material": "rubber",
        "transform": {
          "tx": -0.95,
          "ty": -1.04
        }
      },
      {
        "id": "foot-1",
        "geometry": "foot",
        "material": "rubber",
        "transform": {
          "tx": 0.95,
          "ty": -1.04
        }
      }
    ]
  },
  "field-beacon": {
    "geometries": {
      "base": {
        "kind": "roundedBox",
        "args": [
          1.8,
          0.28,
          1.8,
          0.11,
          4
        ]
      },
      "shell": {
        "kind": "roundedBox",
        "args": [
          1.15,
          1.75,
          1.15,
          0.16,
          4
        ]
      },
      "cap": {
        "kind": "cylinder",
        "args": [
          0.75,
          0.26,
          64
        ]
      },
      "band": {
        "kind": "torus",
        "args": [
          0.62,
          0.075,
          64,
          12
        ]
      },
      "lamp": {
        "kind": "sphere",
        "args": [
          0.56,
          48,
          24
        ]
      },
      "strut": {
        "kind": "roundedBox",
        "args": [
          0.12,
          1.3,
          0.15,
          0.045,
          4
        ]
      }
    },
    "materials": {
      "base": {
        "baseColor": "#3e4d58",
        "metallic": 0.55,
        "roughness": 0.42,
        "emissive": 0
      },
      "shell": {
        "baseColor": "#a9b6bf",
        "metallic": 0.72,
        "roughness": 0.35,
        "emissive": 0
      },
      "band": {
        "baseColor": "#b78348",
        "metallic": 0.83,
        "roughness": 0.32,
        "emissive": 0
      },
      "lamp": {
        "baseColor": "#65c3e4",
        "metallic": 0.25,
        "roughness": 0.24,
        "emissive": 0.22
      }
    },
    "nodes": [
      {
        "id": "base",
        "geometry": "base",
        "material": "base",
        "transform": {
          "ty": -1.05
        }
      },
      {
        "id": "shell",
        "geometry": "shell",
        "material": "shell",
        "transform": {
          "ty": -0.17
        }
      },
      {
        "id": "cap",
        "geometry": "cap",
        "material": "base",
        "transform": {
          "ty": 0.82
        }
      },
      {
        "id": "band",
        "geometry": "band",
        "material": "band",
        "transform": {
          "ty": 0.67
        }
      },
      {
        "id": "lamp",
        "geometry": "lamp",
        "material": "lamp",
        "transform": {
          "ty": 1.13,
          "sy": 0.66
        }
      },
      {
        "id": "strut--1--1",
        "geometry": "strut",
        "material": "base",
        "transform": {
          "tx": -0.48,
          "tz": -0.48,
          "ty": -0.1
        }
      },
      {
        "id": "strut--1-1",
        "geometry": "strut",
        "material": "base",
        "transform": {
          "tx": -0.48,
          "tz": 0.48,
          "ty": -0.1
        }
      },
      {
        "id": "strut-1--1",
        "geometry": "strut",
        "material": "base",
        "transform": {
          "tx": 0.48,
          "tz": -0.48,
          "ty": -0.1
        }
      },
      {
        "id": "strut-1-1",
        "geometry": "strut",
        "material": "base",
        "transform": {
          "tx": 0.48,
          "tz": 0.48,
          "ty": -0.1
        }
      }
    ]
  },
  "architectural-gate": {
    "geometries": {
      "pillar": {
        "kind": "roundedBox",
        "args": [
          0.64,
          3.8,
          0.9,
          0.14,
          4
        ]
      },
      "lintel": {
        "kind": "roundedBox",
        "args": [
          3.2,
          0.7,
          0.9,
          0.14,
          4
        ]
      },
      "base": {
        "kind": "roundedBox",
        "args": [
          1.15,
          0.3,
          1.35,
          0.11,
          4
        ]
      },
      "inset": {
        "kind": "roundedBox",
        "args": [
          0.12,
          2.85,
          0.14,
          0.045,
          4
        ]
      }
    },
    "materials": {
      "stone": {
        "baseColor": "#526475",
        "metallic": 0.12,
        "roughness": 0.69,
        "emissive": 0
      },
      "base": {
        "baseColor": "#303c4b",
        "metallic": 0.25,
        "roughness": 0.64,
        "emissive": 0
      },
      "strip": {
        "baseColor": "#b9cddd",
        "metallic": 0.5,
        "roughness": 0.4,
        "emissive": 0.16
      }
    },
    "nodes": [
      {
        "id": "pillar-0",
        "geometry": "pillar",
        "material": "stone",
        "transform": {
          "tx": -1.15,
          "ty": 0.7
        }
      },
      {
        "id": "base-0",
        "geometry": "base",
        "material": "base",
        "transform": {
          "tx": -1.15,
          "ty": -1.06
        }
      },
      {
        "id": "strip-0",
        "geometry": "inset",
        "material": "strip",
        "transform": {
          "tx": -1.15,
          "ty": 0.7,
          "tz": 0.48
        }
      },
      {
        "id": "pillar-1",
        "geometry": "pillar",
        "material": "stone",
        "transform": {
          "tx": 1.15,
          "ty": 0.7
        }
      },
      {
        "id": "base-1",
        "geometry": "base",
        "material": "base",
        "transform": {
          "tx": 1.15,
          "ty": -1.06
        }
      },
      {
        "id": "strip-1",
        "geometry": "inset",
        "material": "strip",
        "transform": {
          "tx": 1.15,
          "ty": 0.7,
          "tz": 0.48
        }
      },
      {
        "id": "lintel",
        "geometry": "lintel",
        "material": "stone",
        "transform": {
          "ty": 2.6
        }
      }
    ]
  }
};
export const cinematicModelIds=Object.freeze(Object.keys(models));
export function cinematicModel(id){if(!Object.hasOwn(models,id))throw Error('Unknown cinematic model');return structuredClone(models[id])}
