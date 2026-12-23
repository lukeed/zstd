const std = @import("std");
const zstd = std.compress.zstd;

const Input = struct { data: []const u8, packed_data: []const u8 };

var io: std.Io = undefined;
var window: [zstd.default_window_len + zstd.block_size_max]u8 = undefined;
const gpa = std.heap.smp_allocator;

pub fn main(init: std.process.Init) !void {
    io = init.io;
    const args = try init.minimal.args.toSlice(init.arena.allocator());
    var buffer: [4096]u8 = undefined;
    var file: std.Io.File.Writer = .init(.stdout(), io, &buffer);
    const out = &file.interface;
    for ([_][]const u8{ "large", "small" }) |group| {
        const inputs = try read(args[1], group);
        for (inputs) |input| {
            const data = try decode(input);
            defer gpa.free(data);
            if (!std.mem.eql(u8, data, input.data)) return error.Wrong;
        }
        try out.print("decode {s}\t{d}\t0\n", .{ group, try measure(inputs) });
    }
    try out.flush();
}

fn decode(input: Input) ![]u8 {
    var in: std.Io.Reader = .fixed(input.packed_data);
    var d: zstd.Decompress = .init(&in, &window, .{});
    const out = try gpa.alloc(u8, input.data.len);
    try d.reader.readSliceAll(out);
    return out;
}

fn once(inputs: []Input) !void {
    for (inputs) |input| {
        const data = try decode(input);
        std.mem.doNotOptimizeAway(data.ptr);
        gpa.free(data);
    }
}

fn now() u64 {
    return @intCast(std.Io.Clock.awake.now(io).nanoseconds);
}

fn measure(inputs: []Input) !u64 {
    const start = now();
    while (true) {
        try once(inputs);
        if (now() - start >= 200_000_000) break;
    }
    var samples: [1000]u64 = undefined;
    var n: usize = 0;
    var total: u64 = 0;
    while (n < 7 or (total < 400_000_000 and n < samples.len)) : (n += 1) {
        const from = now();
        try once(inputs);
        samples[n] = now() - from;
        total += samples[n];
    }
    std.mem.sort(u64, samples[0..n], {}, std.sort.asc(u64));
    return samples[n / 2];
}

fn read(dir: []const u8, name: []const u8) ![]Input {
    const path = try std.fmt.allocPrint(gpa, "{s}/{s}.bin", .{ dir, name });
    const file = try std.Io.Dir.cwd().readFileAlloc(io, path, gpa, .unlimited);
    const inputs = try gpa.alloc(Input, std.mem.readInt(u32, file[0..4], .little));
    var at: usize = 4;
    for (inputs) |*input| {
        const size = std.mem.readInt(u32, file[at..][0..4], .little);
        const length = std.mem.readInt(u32, file[at + 4 ..][0..4], .little);
        at += 8;
        input.* = .{ .data = file[at..][0..size], .packed_data = file[at + size ..][0..length] };
        at += size + length;
    }
    return inputs;
}
