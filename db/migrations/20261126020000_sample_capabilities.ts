import type {Knex} from "knex";

// Verified native-glyph and language-specific OpenType metadata for existing samples.
// No network calls during migration, and no replacement of owner audits.
const SAMPLES = [
  {
    "name": "PT Sans",
    "weight": 700,
    "source": "https://fonts.google.com/specimen/PT+Sans",
    "capabilities": {
      "glyphs": {
        "0": true,
        "1": true,
        "2": true,
        "3": true,
        "4": true,
        "5": true,
        "6": true,
        "7": true,
        "8": true,
        "9": true,
        "«": true,
        "»": true,
        "Ү": true,
        "ү": true,
        "Ө": true,
        "ө": true,
        "ᠣ": false,
        "ᠩ": false,
        "ᠭ": false,
        "ᠮ": false,
        "ᠯ": false,
        "₮": false,
        "№": true
      },
      "weight": 700,
      "version": 1,
      "features": {
        "locl": false,
        "smcp": false,
        "tnum": false
      },
      "checkedAt": "2026-11-26T07:08:36.699Z",
      "sourceHash": "cfe988a60051e5004fcf0ce0edcd32658482d9ddf332c6a25c86603027189876",
      "traditional": false,
      "featuresByLanguage": {
        "bg": {
          "locl": false,
          "smcp": false,
          "tnum": false
        },
        "mn": {
          "locl": false,
          "smcp": false,
          "tnum": false
        },
        "ru": {
          "locl": false,
          "smcp": false,
          "tnum": false
        },
        "sr": {
          "locl": false,
          "smcp": false,
          "tnum": false
        }
      }
    }
  },
  {
    "name": "PT Serif",
    "weight": 700,
    "source": "https://fonts.google.com/specimen/PT+Serif",
    "capabilities": {
      "glyphs": {
        "0": true,
        "1": true,
        "2": true,
        "3": true,
        "4": true,
        "5": true,
        "6": true,
        "7": true,
        "8": true,
        "9": true,
        "«": true,
        "»": true,
        "Ү": true,
        "ү": true,
        "Ө": true,
        "ө": true,
        "ᠣ": false,
        "ᠩ": false,
        "ᠭ": false,
        "ᠮ": false,
        "ᠯ": false,
        "₮": false,
        "№": true
      },
      "weight": 700,
      "version": 1,
      "features": {
        "locl": false,
        "smcp": false,
        "tnum": false
      },
      "checkedAt": "2026-11-26T07:08:36.759Z",
      "sourceHash": "86fe68d3c03f693cfeb3bfa2410273d3f688c712581d738201bf69fb832545fc",
      "traditional": false,
      "featuresByLanguage": {
        "bg": {
          "locl": false,
          "smcp": false,
          "tnum": false
        },
        "mn": {
          "locl": false,
          "smcp": false,
          "tnum": false
        },
        "ru": {
          "locl": false,
          "smcp": false,
          "tnum": false
        },
        "sr": {
          "locl": false,
          "smcp": false,
          "tnum": false
        }
      }
    }
  },
  {
    "name": "PT Mono",
    "weight": 400,
    "source": "https://fonts.google.com/specimen/PT+Mono",
    "capabilities": {
      "glyphs": {
        "0": true,
        "1": true,
        "2": true,
        "3": true,
        "4": true,
        "5": true,
        "6": true,
        "7": true,
        "8": true,
        "9": true,
        "«": true,
        "»": true,
        "Ү": true,
        "ү": true,
        "Ө": true,
        "ө": true,
        "ᠣ": false,
        "ᠩ": false,
        "ᠭ": false,
        "ᠮ": false,
        "ᠯ": false,
        "₮": false,
        "№": true
      },
      "weight": 400,
      "version": 1,
      "features": {
        "locl": false,
        "smcp": false,
        "tnum": false
      },
      "checkedAt": "2026-11-26T07:08:36.850Z",
      "sourceHash": "db7134f3be63a56f9648aa775cc8980dfd2a28d4eed38cfbf46b118b098eb270",
      "traditional": false,
      "featuresByLanguage": {
        "bg": {
          "locl": false,
          "smcp": false,
          "tnum": false
        },
        "mn": {
          "locl": false,
          "smcp": false,
          "tnum": false
        },
        "ru": {
          "locl": false,
          "smcp": false,
          "tnum": false
        },
        "sr": {
          "locl": false,
          "smcp": false,
          "tnum": false
        }
      }
    }
  },
  {
    "name": "Inter",
    "weight": 900,
    "source": "https://fonts.google.com/specimen/Inter",
    "capabilities": {
      "glyphs": {
        "0": true,
        "1": true,
        "2": true,
        "3": true,
        "4": true,
        "5": true,
        "6": true,
        "7": true,
        "8": true,
        "9": true,
        "«": true,
        "»": true,
        "Ү": true,
        "ү": true,
        "Ө": true,
        "ө": true,
        "ᠣ": false,
        "ᠩ": false,
        "ᠭ": false,
        "ᠮ": false,
        "ᠯ": false,
        "₮": true,
        "№": true
      },
      "weight": 900,
      "version": 1,
      "features": {
        "locl": false,
        "smcp": false,
        "tnum": true
      },
      "checkedAt": "2026-11-26T07:08:36.934Z",
      "sourceHash": "5b717029a2c4cfca2167e97be1157edb24151591e5ec96eb484745c392817a7a",
      "traditional": false,
      "featuresByLanguage": {
        "bg": {
          "locl": false,
          "smcp": false,
          "tnum": true
        },
        "mn": {
          "locl": false,
          "smcp": false,
          "tnum": true
        },
        "ru": {
          "locl": false,
          "smcp": false,
          "tnum": true
        },
        "sr": {
          "locl": false,
          "smcp": false,
          "tnum": true
        }
      }
    }
  },
  {
    "name": "Roboto",
    "weight": 900,
    "source": "https://fonts.google.com/specimen/Roboto",
    "capabilities": {
      "glyphs": {
        "0": true,
        "1": true,
        "2": true,
        "3": true,
        "4": true,
        "5": true,
        "6": true,
        "7": true,
        "8": true,
        "9": true,
        "«": true,
        "»": true,
        "Ү": true,
        "ү": true,
        "Ө": true,
        "ө": true,
        "ᠣ": false,
        "ᠩ": false,
        "ᠭ": false,
        "ᠮ": false,
        "ᠯ": false,
        "₮": false,
        "№": true
      },
      "weight": 900,
      "version": 1,
      "features": {
        "locl": false,
        "smcp": false,
        "tnum": true
      },
      "checkedAt": "2026-11-26T07:08:36.977Z",
      "sourceHash": "313e6c17b507473d4e36e78d554261b26fa8a44e504080c753b689193e07d52d",
      "traditional": false,
      "featuresByLanguage": {
        "bg": {
          "locl": false,
          "smcp": false,
          "tnum": true
        },
        "mn": {
          "locl": false,
          "smcp": false,
          "tnum": true
        },
        "ru": {
          "locl": false,
          "smcp": false,
          "tnum": true
        },
        "sr": {
          "locl": false,
          "smcp": false,
          "tnum": true
        }
      }
    }
  },
  {
    "name": "Noto Serif",
    "weight": 900,
    "source": "https://fonts.google.com/specimen/Noto+Serif",
    "capabilities": {
      "glyphs": {
        "0": true,
        "1": true,
        "2": true,
        "3": true,
        "4": true,
        "5": true,
        "6": true,
        "7": true,
        "8": true,
        "9": true,
        "«": true,
        "»": true,
        "Ү": true,
        "ү": true,
        "Ө": true,
        "ө": true,
        "ᠣ": false,
        "ᠩ": false,
        "ᠭ": false,
        "ᠮ": false,
        "ᠯ": false,
        "₮": true,
        "№": true
      },
      "weight": 900,
      "version": 1,
      "features": {
        "locl": true,
        "smcp": false,
        "tnum": true
      },
      "checkedAt": "2026-11-26T07:08:37.143Z",
      "sourceHash": "59b77059c25e0789520ad8158561d7d06fe6558c67a71cbd9e2eee51b0054d8d",
      "traditional": false,
      "featuresByLanguage": {
        "bg": {
          "locl": true,
          "smcp": false,
          "tnum": true
        },
        "mn": {
          "locl": true,
          "smcp": false,
          "tnum": true
        },
        "ru": {
          "locl": true,
          "smcp": false,
          "tnum": true
        },
        "sr": {
          "locl": true,
          "smcp": false,
          "tnum": true
        }
      }
    }
  },
  {
    "name": "Literata",
    "weight": 900,
    "source": "https://fonts.google.com/specimen/Literata",
    "capabilities": {
      "glyphs": {
        "0": true,
        "1": true,
        "2": true,
        "3": true,
        "4": true,
        "5": true,
        "6": true,
        "7": true,
        "8": true,
        "9": true,
        "«": true,
        "»": true,
        "Ү": true,
        "ү": true,
        "Ө": true,
        "ө": true,
        "ᠣ": false,
        "ᠩ": false,
        "ᠭ": false,
        "ᠮ": false,
        "ᠯ": false,
        "₮": true,
        "№": true
      },
      "weight": 900,
      "version": 1,
      "features": {
        "locl": false,
        "smcp": false,
        "tnum": true
      },
      "checkedAt": "2026-11-26T07:08:37.179Z",
      "sourceHash": "0d6f66968f163059d14a1320d40f773fec7123e877ea4fe9e9dd463ef64673c9",
      "traditional": false,
      "featuresByLanguage": {
        "bg": {
          "locl": false,
          "smcp": false,
          "tnum": true
        },
        "mn": {
          "locl": false,
          "smcp": false,
          "tnum": true
        },
        "ru": {
          "locl": false,
          "smcp": false,
          "tnum": true
        },
        "sr": {
          "locl": false,
          "smcp": false,
          "tnum": true
        }
      }
    }
  },
  {
    "name": "IBM Plex Sans",
    "weight": 700,
    "source": "https://fonts.google.com/specimen/IBM+Plex+Sans",
    "capabilities": {
      "glyphs": {
        "0": true,
        "1": true,
        "2": true,
        "3": true,
        "4": true,
        "5": true,
        "6": true,
        "7": true,
        "8": true,
        "9": true,
        "«": true,
        "»": true,
        "Ү": true,
        "ү": true,
        "Ө": true,
        "ө": true,
        "ᠣ": false,
        "ᠩ": false,
        "ᠭ": false,
        "ᠮ": false,
        "ᠯ": false,
        "₮": true,
        "№": true
      },
      "weight": 700,
      "version": 1,
      "features": {
        "locl": true,
        "smcp": false,
        "tnum": false
      },
      "checkedAt": "2026-11-26T07:08:36.616Z",
      "sourceHash": "e129a20e8ff7c907ffd07124b573e88c323b7b18afc934d4aa539a3e0f2fe100",
      "traditional": false,
      "featuresByLanguage": {
        "bg": {
          "locl": true,
          "smcp": false,
          "tnum": false
        },
        "mn": {
          "locl": false,
          "smcp": false,
          "tnum": false
        },
        "ru": {
          "locl": false,
          "smcp": false,
          "tnum": false
        },
        "sr": {
          "locl": false,
          "smcp": false,
          "tnum": false
        }
      }
    }
  },
  {
    "name": "JetBrains Mono",
    "weight": 800,
    "source": "https://fonts.google.com/specimen/JetBrains+Mono",
    "capabilities": {
      "glyphs": {
        "0": true,
        "1": true,
        "2": true,
        "3": true,
        "4": true,
        "5": true,
        "6": true,
        "7": true,
        "8": true,
        "9": true,
        "«": true,
        "»": true,
        "Ү": true,
        "ү": true,
        "Ө": true,
        "ө": true,
        "ᠣ": false,
        "ᠩ": false,
        "ᠭ": false,
        "ᠮ": false,
        "ᠯ": false,
        "₮": true,
        "№": true
      },
      "weight": 800,
      "version": 1,
      "features": {
        "locl": false,
        "smcp": false,
        "tnum": false
      },
      "checkedAt": "2026-11-26T07:08:36.800Z",
      "sourceHash": "bc31e0b0583e8530795907883e768597bf7bdb4e47a65861dc393b4411439e22",
      "traditional": false,
      "featuresByLanguage": {
        "bg": {
          "locl": false,
          "smcp": false,
          "tnum": false
        },
        "mn": {
          "locl": false,
          "smcp": false,
          "tnum": false
        },
        "ru": {
          "locl": false,
          "smcp": false,
          "tnum": false
        },
        "sr": {
          "locl": false,
          "smcp": false,
          "tnum": false
        }
      }
    }
  },
  {
    "name": "Noto Sans",
    "weight": 900,
    "source": "https://fonts.google.com/specimen/Noto+Sans",
    "capabilities": {
      "glyphs": {
        "0": true,
        "1": true,
        "2": true,
        "3": true,
        "4": true,
        "5": true,
        "6": true,
        "7": true,
        "8": true,
        "9": true,
        "«": true,
        "»": true,
        "Ү": true,
        "ү": true,
        "Ө": true,
        "ө": true,
        "ᠣ": false,
        "ᠩ": false,
        "ᠭ": false,
        "ᠮ": false,
        "ᠯ": false,
        "₮": true,
        "№": true
      },
      "weight": 900,
      "version": 1,
      "features": {
        "locl": true,
        "smcp": false,
        "tnum": true
      },
      "checkedAt": "2026-11-26T07:08:37.070Z",
      "sourceHash": "a01579f3792f3f0bda40dfa60087a3e1065217da576fdd27e13c9b6dda1c24cb",
      "traditional": false,
      "featuresByLanguage": {
        "bg": {
          "locl": true,
          "smcp": false,
          "tnum": true
        },
        "mn": {
          "locl": true,
          "smcp": false,
          "tnum": true
        },
        "ru": {
          "locl": true,
          "smcp": false,
          "tnum": true
        },
        "sr": {
          "locl": true,
          "smcp": false,
          "tnum": true
        }
      }
    }
  }
];

export async function up(knex: Knex): Promise<void> {
  for (const sample of SAMPLES) {
    await knex("fonts").where({name: sample.name, display_weight: sample.weight, source_url: sample.source})
      .whereNull("capabilities").update({capabilities: JSON.stringify(sample.capabilities)});
  }
}

export async function down(): Promise<void> {
  // Retain audit data; the preceding schema migration owns the column.
}
