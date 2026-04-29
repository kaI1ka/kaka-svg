import { SVG } from '@ohos/svg'
import common from '@ohos.app.ability.common'
import { RenderOptions } from '@ohos/svg/src/main/ets/components/RenderOptions'
import { Length } from '@ohos/svg/src/main/ets/components/utils/SVGBase'
import { SVGRenderer } from '@ohos/svg/src/main/ets/components/utils/SVGRenderer'
import { CanvasImpl, MiniCanvasAttribute } from '@ohos/svg/src/main/ets/components/utils/mini_canvas'

@Component
struct KaSvgContent {
  @Prop @Watch('onSvgHtmlChanged') svgHtml: string = ''

  private context2D: CanvasRenderingContext2D = new CanvasRenderingContext2D(
    new RenderingContextSettings(true)
  )
  private canvas: CanvasImpl | null = null
  private parsedSvg: SVG | null = null
  private viewWidth: number = 0
  private viewHeight: number = 0

  private onSvgHtmlChanged(): void {
    this.parseSvg()
    this.renderSvg()
  }

  private parseSvg(): void {
    if (this.svgHtml.length === 0) {
      this.parsedSvg = null
      return
    }
    try {
      const svg = SVG.getFromString(this.svgHtml)
      const root = svg.getRootElement()
      if (root.viewBox != null) {
        root.width = new Length(root.viewBox.width)
        root.height = new Length(root.viewBox.height)
      }
      this.parsedSvg = svg
    } catch (e) {
      console.error('[ka-svg] parse svg failed', e)
      this.parsedSvg = null
    }
  }

  private async renderSvg(): Promise<void> {
    if (this.canvas == null) return
    this.context2D.reset()
    this.canvas.restore()
    this.canvas.clear()

    const svg = this.parsedSvg
    if (svg == null || this.viewWidth <= 0 || this.viewHeight <= 0) return

    const root = svg.getRootElement()
    if (root.viewBox != null) {
      const vbw = px2vp(root.viewBox.width)
      const vbh = px2vp(root.viewBox.height)
      if (vbw > 0 && vbh > 0) {
        const scale = Math.min(this.viewWidth / vbw, this.viewHeight / vbh)
        const dx = (this.viewWidth - vbw * scale) / 2
        const dy = (this.viewHeight - vbh * scale) / 2
        this.context2D.setTransform(scale, 0, 0, scale, dx, dy)
      }
    }

    try {
      const renderer = new SVGRenderer(
        this.canvas,
        svg.base.renderDPI,
        svg.base.externalFileResolver
      )
      await renderer.renderDocument(
        svg.base,
        new RenderOptions(),
        getContext(this) as common.UIAbilityContext
      )
    } catch (e) {
      console.error('[ka-svg] render failed', e)
    }
  }

  aboutToAppear(): void {
    this.parseSvg()
  }

  build() {
    Canvas(this.context2D)
      .width('100%')
      .height('100%')
      .onReady(() => {
        this.canvas = new CanvasImpl(
          this.context2D,
          MiniCanvasAttribute.checkAttribute(undefined)
        )
        this.viewWidth = this.context2D.width
        this.viewHeight = this.context2D.height
        this.renderSvg()
      })
      .onAreaChange((_: Area, newValue: Area) => {
        const w = Number(newValue.width)
        const h = Number(newValue.height)
        if (w <= 0 || h <= 0) return
        if (this.viewWidth === w && this.viewHeight === h) return
        this.viewWidth = w
        this.viewHeight = h
        this.renderSvg()
      })
  }
}

@Builder
export function buildSvg(params: ESObject) {
  KaSvgContent({
    svgHtml: (params['svgHtml'] as string | undefined) ?? ''
  })
}
