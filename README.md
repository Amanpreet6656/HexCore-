# HexCore

A virtual CPU, two-pass assembler, live hardware debugger, and 32x32 memory-mapped pixel display built from scratch using pure HTML, CSS, and Vanilla JavaScript. Zero frameworks, zero build tools, zero external dependencies.

## What It Does

HexCore simulates a complete 4KB computer inside the browser so you can write assembly code, inspect every byte of RAM and register state per clock cycle, and render graphics directly through memory-mapped Video RAM.

### Key Features

- **Virtual CPU (`cpu.js`)**: Fetch-decode-execute cycle with 4 general-purpose 16-bit registers (`A`, `B`, `C`, `D`), Program Counter (`PC`), Stack Pointer (`SP`), and status flags (`Z`, `C`).
- **Two-Pass Assembler (`assembler.js`)**: Compiles human-readable assembly with labels (`loop:`, `JMP loop`), hex/decimal literals, and line-numbered syntax errors into raw machine bytes.
- **Live Hardware Debugger (`ui.js`)**: Real-time register cards, flag indicators, and a live Memory Hex Grid highlighting the active `PC` address.
- **Memory-Mapped I/O**:
  - **32x32 Pixel Display**: Writing color values (`0` to `15`) into Video RAM (`0x0C00` to `0x0FFF`) renders pixels directly onto the canvas.
  - **Keyboard Register**: Key presses are written to `0x0BFF` so assembly programs can read real-time player input.
- **Variable Clock Speed**: Step one instruction at a time in slow motion or run batched cycles at full speed for interactive games.

## Memory Map (4KB / 4,096 Bytes)

| Address Range | Size | Purpose |
| :--- | :--- | :--- |
| `0x0000` - `0x0AFF` | 2,816 B | Program & Data RAM |
| `0x0B00` - `0x0BFE` | 255 B | Call Stack (`SP` starts at `0x0BFF`, grows downward) |
| `0x0BFF` | 1 B | Keyboard Input Register |
| `0x0C00` - `0x0FFF` | 1,024 B | Video RAM (`32 x 32` pixels, 1 byte per pixel) |

## Instruction Set

| Category | Instructions |
| :--- | :--- |
| **Data** | `LOAD`, `MOV`, `LOADM`, `STOREM` |
| **Math & Logic** | `ADD`, `SUB`, `CMP` |
| **Branching** | `JMP`, `JZ`, `JNZ`, `JC` |
| **Stack & Control** | `PUSH`, `POP`, `CALL`, `RET`, `NOP`, `HALT` |

### Example Program

```asm
; Fill the first pixel of Video RAM with color 12
LOAD A, 0x0C00
LOAD B, 12
STOREM [A], B
HALT
```

## Project Structure

```text
hexcore/
├── index.html          # Main workbench layout
├── favicon.svg         # Tab icon
├── css/
│   └── style.css       # Hardware workbench theme and grid layout
└── js/
    ├── isa.js          # Shared opcodes and register definitions
    ├── cpu.js          # Virtual CPU core (RAM, registers, flags, step loop)
    ├── assembler.js    # Two-pass assembly compiler
    ├── presets.js      # Built-in demo programs
    ├── ui.js           # Hex grid, register view, and VRAM canvas renderer
    ├── main.js         # Clock loop, controls, keyboard input, URL sharing
    └── tests.js        # CPU and assembler sanity checks
```

## Running Locally

Because the JavaScript modules use native ES `import`/`export`, serve the folder over a local HTTP server instead of opening `index.html` via `file://`:

```bash
# Option 1: Python
python -m http.server 8000

# Option 2: Node.js
npx serve .
```

Then open `http://localhost:8000` in your browser (or use the **Live Server** extension in VS Code).

## License

MIT
