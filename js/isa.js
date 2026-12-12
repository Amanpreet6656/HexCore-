export const MEMORY_SIZE = 4096; // 4KB memory size
export const PROGRAM_START = 0x0000; // Program start address
export const STACK_START = 0x0bff; // Stack start address
export const KEY_ADDR = 0x0bff;
export const VRAM_START = 0x0c00; // VRAM start address
export const VRAM_SIZE = 1024;
export const SCREEN_WIDTH = 32;
export const SCREEN_HEIGHT = 32;

export const REGISTERS = {
    A: 0,
    B: 1,
    C: 2,
    D: 3,
};

export const REG_NAMES = ['A', 'B', 'C', 'D'];

export const OPCODES = {
    NOP: 0x00,
    LOAD_IMM: 0x01,
    MOV: 0X02,
    LOADM: 0x03,
    STOREM: 0x04,
    ADD_IMM: 0x05,
    ADD_REG: 0x06,
    SUB_IMM: 0x07,
    SUB_REG: 0x08,
    CMP_IMM: 0x09,
    CMP_REG: 0x0a,
    JMP: 0x0b,
    JZ: 0x0c,
    JNZ: 0x0d,
    JC: 0x0e,
    PUSH: 0x0f,
    POP: 0x10,
    CALL: 0x11,
    RET: 0x12,
    AND_IMM: 0x13,
    SHL_IMM: 0x14,
    SHR_IMM: 0x15,
    RAND: 0x16,
    HALT: 0xff,
};

export const PALETTE = [
    '#0d1117', 
    '#e6edf3', 
    '#8b949e', 
    '#f85149', 
    '#fb8f44', 
    '#d29922', 
    '#e3b341', 
    '#3fb950', 
    '#2ea043', 
    '#39c5cf', 
    '#58a6ff', 
    '#1f6feb', 
    '#a5d6ff', 
    '#f778ba', 
    '#ff7b72', 
    '#7ee787', 
];