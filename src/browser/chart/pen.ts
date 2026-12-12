// Canvas text with tabular digits: every digit gets the widest digit's cell, so prices don't
// jitter as they change, whatever the font.

export type Align = "left" | "center" | "right";

export class Pen {
  readonly ctx: CanvasRenderingContext2D;
  #cell = 0;

  constructor(ctx: CanvasRenderingContext2D) {
    this.ctx = ctx;
  }

  font(size: number, weight: number, family: string): void {
    this.ctx.font = `${weight} ${size}px ${family}`;
    this.#cell = Math.max(..."0123456789".split("").map((d) => this.ctx.measureText(d).width));
  }

  width(text: string): number {
    let w = 0;
    for (const ch of text) w += isDigit(ch) ? this.#cell : this.ctx.measureText(ch).width;
    return w;
  }

  text(text: string, x: number, y: number, align: Align): void {
    const { ctx } = this;
    let cx = x;
    if (align === "right") cx -= this.width(text);
    if (align === "center") cx -= this.width(text) / 2;
    ctx.textAlign = "left";
    for (const ch of text) {
      const m = ctx.measureText(ch).width;
      if (isDigit(ch)) {
        ctx.fillText(ch, cx + (this.#cell - m) / 2, y);
        cx += this.#cell;
      } else {
        ctx.fillText(ch, cx, y);
        cx += m;
      }
    }
  }
}

const isDigit = (ch: string) => ch >= "0" && ch <= "9";
