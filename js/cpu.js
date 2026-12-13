import {
    MEMORY_SIZE,
    OPCODES,
    PROGRAM_START,
    REG_NAMES,
    STACK_START,
} from './isa.js';

export class CPU {
    constructor() {
        this.memory = new Uint8Array(MEMORY_SIZE);
        this.regs = new Uint16Array(4);
        this.pc = PROGRAM_START,
        this.sp = STACK_START,
        this.flags = { Z: false, C: false };
        this.halted = false;
        this.cycles = 0,
        this.lastInstruction = 'READY';
        this.error = null;
    }
    reset() {
        this.memory.fill(0);
        this.regs.fill(0);
        this.pc = PROGRAM_START;
        this.sp = STACK_START;
        this.flags.Z = false;
        this.flags.C = false;
        this.halted = false;
        this.cycles = 0;
        this.lastInstruction = 'READY';
        this.error = null;
    }
    loadProgram(bytes) {
        this.reset();
        if (bytes.length > 0x0b00) {
            throw new Error(`Program size (${bytes.length} bytes) exceeds program RAM (2816 bytes).`);
        }
        for (let i = 0; i < bytes.length; i++) {
            this.memory[i] = bytes[i] & 0xff;
        }
    }

// Read 1 byte at PC, then move PC forward by 1
readByte() {
    const val = this.memory[this.pc & 0x0fff];
    this.pc = (this.pc + 1) & 0x0fff;
    return val;
}
// Read 2 bytes and glue them into one big number (0..65535)
readUint16() {
    const hi = this.readByte();
    const lo = this.readByte();
    return (hi << 8) | lo;
}

// Save a 16-bit number onto the stack (grows downward)
push16(value) {
    this.sp = (this.sp - 1) & 0x0fff;
    this.memory[this.sp] = value & 0xff;        // low byte
    this.sp = (this.sp - 1) & 0x0fff;
    this.memory[this.sp] = (value >> 8) & 0xff; // high byte
}

// Take the last saved 16-bit number back off the stack
pop16() {
    const hi = this.memory[this.sp & 0x0fff];
    this.sp = (this.sp + 1) & 0x0fff;
    const lo = this.memory[this.sp & 0x0fff];
    this.sp = (this.sp + 1) & 0x0fff;
    return (hi << 8) | lo;
}

// Wrap math results to 0..65535 and update Z / C flags
setMathFlags(result) {
    const wrapped = result & 0xffff;
    this.flags.Z = wrapped === 0;
    this.flags.C = result < 0 || result > 0xffff;
    return wrapped;
}

step() {
    if (this.halted) return false;

    const startPc = this.pc;
    const opcode = this.readByte();

    switch (opcode) {
        // 1. DATA MOVEMENT (set variables, copy variables, read/write RAM)
        case OPCODES.NOP:
            this.lastInstruction = 'NOP';
            break;

        case OPCODES.LOAD_IMM: {
            const reg = this.readByte() & 0x03; // & 0x03 forces 0..3 (A..D)
            const val = this.readUint16();
            this.regs[reg] = val;
            this.lastInstruction = `LOAD ${REG_NAMES[reg]}, 0x${val.toString(16).toUpperCase()}`;
            break;
        }

        case OPCODES.MOV: {
            const dst = this.readByte() & 0x03;
            const src = this.readByte() & 0x03;
            this.regs[dst] = this.regs[src];
            this.lastInstruction = `MOV ${REG_NAMES[dst]}, ${REG_NAMES[src]}`;
            break;
        }

        case OPCODES.LOADM: { // Read a byte from RAM using a register as the address
            const dst = this.readByte() & 0x03;
            const addrReg = this.readByte() & 0x03;
            const addr = this.regs[addrReg] & 0x0fff;
            this.regs[dst] = this.memory[addr];
            this.flags.Z = this.regs[dst] === 0;
            this.lastInstruction = `LOADM ${REG_NAMES[dst]}, [${REG_NAMES[addrReg]}]`;
            break;
        }

        case OPCODES.STOREM: { // Write a register's value into RAM (used to draw pixels!)
            const addrReg = this.readByte() & 0x03;
            const src = this.readByte() & 0x03;
            const addr = this.regs[addrReg] & 0x0fff;
            this.memory[addr] = this.regs[src] & 0xff;
            this.lastInstruction = `STOREM [${REG_NAMES[addrReg]}], ${REG_NAMES[src]}`;
            break;
        }

        // 2. MATH & COMPARE (ADD, SUB, CMP for both _IMM and _REG)
        case OPCODES.ADD_IMM: {
            const reg = this.readByte() & 0x03;
            const val = this.readUint16();
            this.regs[reg] = this.setMathFlags(this.regs[reg] + val);
            this.lastInstruction = `ADD ${REG_NAMES[reg]}, ${val}`;
            break;
        }
        case OPCODES.ADD_REG: {
            const dst = this.readByte() & 0x03;
            const src = this.readByte() & 0x03;
            this.regs[dst] = this.setMathFlags(this.regs[dst] + this.regs[src]);
            this.lastInstruction = `ADD ${REG_NAMES[dst]}, ${REG_NAMES[src]}`;
            break;
        }
        // (SUB_IMM and SUB_REG follow the exact same pattern with minus "-")
        // (CMP_IMM and CMP_REG call setMathFlags(a - b) WITHOUT saving the result)

        // 3. JUMPS (change this.pc to jump around the program)
        case OPCODES.JMP: {
            const addr = this.readUint16() & 0x0fff;
            this.pc = addr;
            this.lastInstruction = `JMP 0x${addr.toString(16).toUpperCase().padStart(4, '0')}`;
            break;
        }
        case OPCODES.JZ: { // Only jump if Zero flag is true
            const addr = this.readUint16() & 0x0fff;
            if (this.flags.Z) this.pc = addr;
            this.lastInstruction = `JZ 0x${addr.toString(16).toUpperCase().padStart(4, '0')}`;
            break;
        }
        // (JNZ jumps if !this.flags.Z; JC jumps if this.flags.C)

        // 4. STACK & FUNCTIONS (PUSH, POP, CALL, RET)
        case OPCODES.PUSH: {
            const reg = this.readByte() & 0x03;
            this.push16(this.regs[reg]);
            this.lastInstruction = `PUSH ${REG_NAMES[reg]}`;
            break;
        }
        case OPCODES.POP: {
            const reg = this.readByte() & 0x03;
            this.regs[reg] = this.pop16();
            this.lastInstruction = `POP ${REG_NAMES[reg]}`;
            break;
        }
        case OPCODES.CALL: { // Save where we are, then jump to the function
            const addr = this.readUint16() & 0x0fff;
            this.push16(this.pc);
            this.pc = addr;
            this.lastInstruction = `CALL 0x${addr.toString(16).toUpperCase().padStart(4, '0')}`;
            break;
        }
        case OPCODES.RET: { // Come back to where CALL left off
            this.pc = this.pop16() & 0x0fff;
            this.lastInstruction = 'RET';
            break;
        }

        // 5. BITWISE, RANDOM, HALT & ERRORS
        case OPCODES.AND_IMM: {
            const reg = this.readByte() & 0x03;
            const val = this.readUint16();
            this.regs[reg] = this.regs[reg] & val;
            this.flags.Z = this.regs[reg] === 0;
            this.flags.C = false;
            this.lastInstruction = `AND ${REG_NAMES[reg]}, ${val}`;
            break;
        }
        // (SHL_IMM shifts left: (regs[reg] << val) & 0xffff)
        // (SHR_IMM shifts right: (regs[reg] >>> val) & 0xffff)
        // (RAND sets regs[reg] = Math.floor(Math.random() * 256))

        case OPCODES.HALT:
            this.halted = true;
            this.lastInstruction = 'HALT';
            break;

        default:
            this.halted = true;
            this.error = `Unknown opcode 0x${opcode.toString(16).toUpperCase()} at 0x${startPc.toString(16).toUpperCase()}`;
            this.lastInstruction = 'ERR';
            return false;
    }

    this.cycles += 1;
    return !this.halted;
}
run(maxCycles = 10000) {
    let executed = 0;
    while (!this.halted && executed < maxCycles) {
        this.step();
        executed += 1;
    }
    return executed;
}
}