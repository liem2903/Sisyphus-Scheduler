// Playful accent tints, picked deterministically from a string so the same
// event / friend always gets the same colour.
export type Tint = { soft: string, solid: string, text: string };

const tints: Tint[] = [
    { soft: "bg-sage-soft", solid: "bg-sage", text: "text-sage-dark" },
    { soft: "bg-peach-soft", solid: "bg-peach", text: "text-[#B4622A]" },
    { soft: "bg-sky-soft", solid: "bg-sky", text: "text-[#3F6FA5]" },
    { soft: "bg-sun-soft", solid: "bg-sun", text: "text-[#9A7414]" },
    { soft: "bg-lilac-soft", solid: "bg-lilac", text: "text-[#6B51A3]" },
];

export function tintFor(key: string): Tint {
    let hash = 0;
    for (let i = 0; i < key.length; i++) hash = (hash * 31 + key.charCodeAt(i)) | 0;
    return tints[Math.abs(hash) % tints.length];
}
