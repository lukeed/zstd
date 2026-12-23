package main

import (
	"bytes"
	"encoding/binary"
	"encoding/json"
	"fmt"
	"os"
	"slices"
	"time"

	"github.com/klauspost/compress/zstd"
)

type input struct{ data, packed []byte }

type row struct {
	Library string  `json:"library"`
	Task    string  `json:"task"`
	Ms      float64 `json:"ms"`
	Bytes   int     `json:"bytes"`
}

const name = "klauspost/compress"

// The encoders & the decoder are reused, as a real Go program would.
func main() {
	rows := []row{}
	decoder, err := zstd.NewReader(nil, zstd.WithDecoderConcurrency(1))
	must(err)
	for _, group := range []string{"large", "small"} {
		inputs := read(group)
		decode := func(i input) []byte {
			output, err := decoder.DecodeAll(i.packed, make([]byte, 0, len(i.data)))
			must(err)
			return output
		}
		for _, i := range inputs {
			check(bytes.Equal(decode(i), i.data), name)
		}
		ms := measure(func() {
			for _, i := range inputs {
				decode(i)
			}
		})
		rows = append(rows, row{name, "decode " + group, ms, 0})
		for _, level := range []int{1, 3, 9} {
			encoder, err := zstd.NewWriter(nil, zstd.WithEncoderConcurrency(1), zstd.WithEncoderCRC(false),
				zstd.WithEncoderLevel(zstd.EncoderLevelFromZstd(level)))
			must(err)
			total := 0
			for _, i := range inputs {
				packed := encoder.EncodeAll(i.data, nil)
				total += len(packed)
				check(bytes.Equal(decode(input{i.data, packed}), i.data), name)
			}
			ms := measure(func() {
				for _, i := range inputs {
					encoder.EncodeAll(i.data, nil)
				}
			})
			rows = append(rows, row{name, fmt.Sprintf("encode %s %d", group, level), ms, total})
		}
	}
	must(json.NewEncoder(os.Stdout).Encode(rows))
}

func read(name string) []input {
	file, err := os.ReadFile(os.Args[1] + "/" + name + ".bin")
	must(err)
	next := func(n int) []byte {
		part := file[:n]
		file = file[n:]
		return part
	}
	number := func() int { return int(binary.LittleEndian.Uint32(next(4))) }
	inputs := make([]input, number())
	for n := range inputs {
		size, length := number(), number()
		inputs[n] = input{next(size), next(length)}
	}
	return inputs
}

func measure(call func()) float64 {
	for start := time.Now(); ; {
		call()
		if time.Since(start) >= 200*time.Millisecond {
			break
		}
	}
	samples := []time.Duration{}
	total := time.Duration(0)
	for len(samples) < 7 || (total < 400*time.Millisecond && len(samples) < 1000) {
		start := time.Now()
		call()
		ms := time.Since(start)
		samples = append(samples, ms)
		total += ms
	}
	slices.Sort(samples)
	return float64(samples[len(samples)/2]) / 1e6
}

func check(ok bool, name string) {
	if !ok {
		panic(name + " is wrong")
	}
}

func must(err error) {
	if err != nil {
		panic(err)
	}
}
