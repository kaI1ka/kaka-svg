/**
 * kaka-svg 纯 JS 核心引擎（供传统 uni-app Vue 2 & Vue 3 全端共用，不含任何 TS/UTS 类型注解）
 * 覆盖：Web/H5、App-Vue（Android / iOS / HarmonyOS NEXT）、主流小程序（微信/支付宝/抖音/百度/QQ/快手/鸿蒙元服务）
 */

var BASE64_CHARS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/'

var IGNORE_PAINT_VALUES = [
  'none',
  'transparent',
  'inherit',
  'initial',
  'unset',
  'context-fill',
  'context-stroke'
]

var svgTextCache = Object.create(null)
var svgInflightMap = Object.create(null)

/**
 * 格式化尺寸单位：纯数字或数字字符串自动补 px，带单位字符串原样返回
 */
export function formatUnit(val) {
  if (val === null || val === undefined || val === '') {
    return ''
  }
  if (typeof val === 'number') {
    return isNaN(val) ? '' : val + 'px'
  }
  var str = String(val).trim()
  if (!str) {
    return ''
  }
  if (/^-?\d+(\.\d+)?$/.test(str)) {
    return str + 'px'
  }
  return str
}

/**
 * 纯算法 UTF-8 字符串转 Base64（不依赖 TextEncoder / btoa，适配支付宝/抖音及低版本小程序基础库）
 */
export function utf8ToBase64(input) {
  if (!input) {
    return ''
  }
  var str = String(input)
  var bytes = []
  var i = 0
  var len = str.length
  while (i < len) {
    var code = str.charCodeAt(i)
    if (code >= 0xd800 && code <= 0xdbff && i + 1 < len) {
      var next = str.charCodeAt(i + 1)
      if (next >= 0xdc00 && next <= 0xdfff) {
        code = ((code - 0xd800) << 10) + (next - 0xdc00) + 0x10000
        i += 1
      }
    }
    if (code < 0x80) {
      bytes.push(code)
    } else if (code < 0x800) {
      bytes.push(0xc0 | (code >> 6))
      bytes.push(0x80 | (code & 0x3f))
    } else if (code < 0x10000) {
      bytes.push(0xe0 | (code >> 12))
      bytes.push(0x80 | ((code >> 6) & 0x3f))
      bytes.push(0x80 | (code & 0x3f))
    } else {
      bytes.push(0xf0 | (code >> 18))
      bytes.push(0x80 | ((code >> 12) & 0x3f))
      bytes.push(0x80 | ((code >> 6) & 0x3f))
      bytes.push(0x80 | (code & 0x3f))
    }
    i += 1
  }

  var out = []
  var byteLen = bytes.length
  var j = 0
  while (j < byteLen) {
    var b0 = bytes[j]
    var hasB1 = j + 1 < byteLen
    var hasB2 = j + 2 < byteLen
    var b1 = hasB1 ? bytes[j + 1] : 0
    var b2 = hasB2 ? bytes[j + 2] : 0
    var triplet = (b0 << 16) | (b1 << 8) | b2

    out.push(BASE64_CHARS.charAt((triplet >> 18) & 0x3f))
    out.push(BASE64_CHARS.charAt((triplet >> 12) & 0x3f))
    out.push(hasB1 ? BASE64_CHARS.charAt((triplet >> 6) & 0x3f) : '=')
    out.push(hasB2 ? BASE64_CHARS.charAt(triplet & 0x3f) : '=')
    j += 3
  }
  return out.join('')
}

/**
 * 纯算法 Base64 解码为 UTF-8 字符串
 */
export function base64ToUtf8(b64) {
  if (!b64) {
    return ''
  }
  var clean = String(b64).replace(/[\r\n\s]/g, '')
  var bytes = []
  var buffer = 0
  var bits = 0
  for (var i = 0; i < clean.length; i++) {
    var ch = clean.charAt(i)
    if (ch === '=') {
      break
    }
    var idx = BASE64_CHARS.indexOf(ch)
    if (idx < 0) {
      continue
    }
    buffer = (buffer << 6) | idx
    bits += 6
    if (bits >= 8) {
      bits -= 8
      bytes.push((buffer >> bits) & 0xff)
    }
  }

  var chars = []
  var k = 0
  var n = bytes.length
  while (k < n) {
    var c0 = bytes[k]
    if (c0 < 0x80) {
      chars.push(String.fromCharCode(c0))
      k += 1
    } else if ((c0 & 0xe0) === 0xc0 && k + 1 < n) {
      chars.push(String.fromCharCode(((c0 & 0x1f) << 6) | (bytes[k + 1] & 0x3f)))
      k += 2
    } else if ((c0 & 0xf0) === 0xe0 && k + 2 < n) {
      chars.push(
        String.fromCharCode(
          ((c0 & 0x0f) << 12) | ((bytes[k + 1] & 0x3f) << 6) | (bytes[k + 2] & 0x3f)
        )
      )
      k += 3
    } else if ((c0 & 0xf8) === 0xf0 && k + 3 < n) {
      var cp =
        ((c0 & 0x07) << 18) |
        ((bytes[k + 1] & 0x3f) << 12) |
        ((bytes[k + 2] & 0x3f) << 6) |
        (bytes[k + 3] & 0x3f)
      var offset = cp - 0x10000
      chars.push(String.fromCharCode(0xd800 + (offset >> 10)))
      chars.push(String.fromCharCode(0xdc00 + (offset & 0x3ff)))
      k += 4
    } else {
      k += 1
    }
  }
  return chars.join('')
}

/**
 * 将 SVG XML 编码为标准 Base64 Data URI
 */
export function svgToDataUri(svgHtml) {
  if (!svgHtml) {
    return ''
  }
  return 'data:image/svg+xml;base64,' + utf8ToBase64(svgHtml)
}

function isReplaceablePaint(rawColor) {
  if (!rawColor) {
    return false
  }
  var trimmed = String(rawColor).trim()
  if (!trimmed) {
    return false
  }
  var lower = trimmed.toLowerCase()
  if (IGNORE_PAINT_VALUES.indexOf(lower) !== -1) {
    return false
  }
  if (lower.indexOf('url(') === 0) {
    return false
  }
  return true
}

export function normalizeColorKey(rawColor) {
  var s = String(rawColor || '').trim().toLowerCase()
  if (/^#[0-9a-f]{3}$/.test(s)) {
    var r = s.charAt(1)
    var g = s.charAt(2)
    var b = s.charAt(3)
    return '#' + r + r + g + g + b + b
  }
  if (/^#[0-9a-f]{4}$/.test(s)) {
    var r4 = s.charAt(1)
    var g4 = s.charAt(2)
    var b4 = s.charAt(3)
    var a4 = s.charAt(4)
    return '#' + r4 + r4 + g4 + g4 + b4 + b4 + a4 + a4
  }
  if (s.indexOf('(') > 0) {
    return s.replace(/\s+/g, '')
  }
  return s
}

function splitImportantSuffix(rawVal) {
  var trimmed = String(rawVal || '').trim()
  var lower = trimmed.toLowerCase()
  var impIdx = lower.lastIndexOf('!important')
  if (impIdx > 0 && impIdx + 10 === lower.length) {
    return [trimmed.substring(0, impIdx).trim(), ' !important']
  }
  return [trimmed, '']
}

function buildNormalizedColorMap(colorMap) {
  var result = Object.create(null)
  var hasAny = false
  if (colorMap && typeof colorMap === 'object') {
    var keys = Object.keys(colorMap)
    for (var i = 0; i < keys.length; i++) {
      var k = keys[i]
      var v = colorMap[k]
      if (typeof v === 'string' && v.trim()) {
        result[normalizeColorKey(k)] = v.trim()
        hasAny = true
      }
    }
  }
  return { map: result, hasAny: hasAny }
}

function getPreserveAspectRatio(mode) {
  if (mode === 'scaleToFill') {
    return 'none'
  }
  if (mode === 'aspectFill') {
    return 'xMidYMid slice'
  }
  return 'xMidYMid meet'
}

function parseSvgDimension(raw) {
  if (!raw) {
    return 0
  }
  var s = String(raw).trim()
  if (!s || s.charAt(s.length - 1) === '%') {
    return 0
  }
  var m = s.match(/^(\d+(?:\.\d+)?)(px)?$/i)
  if (m && m[1]) {
    var n = parseFloat(m[1])
    if (!isNaN(n) && n > 0) {
      return n
    }
  }
  return 0
}

function getTagAttribute(openTag, attrName) {
  var pattern = new RegExp('\\s' + attrName + '\\s*=\\s*([\'"])([^\'"]*)\\1', 'i')
  var m = openTag.match(pattern)
  return m && m[2] !== undefined ? m[2] : null
}

function setTagAttribute(openTag, attrName, attrValue) {
  var pattern = new RegExp('(\\s' + attrName + '\\s*=\\s*)([\'"])([^\'"]*)\\2', 'i')
  if (pattern.test(openTag)) {
    return openTag.replace(pattern, function (_match, prefix, quote) {
      return prefix + quote + attrValue + quote
    })
  }
  if (openTag.slice(-2) === '/>') {
    return openTag.slice(0, -2) + ' ' + attrName + '="' + attrValue + '"/>'
  }
  if (openTag.slice(-1) === '>') {
    return openTag.slice(0, -1) + ' ' + attrName + '="' + attrValue + '">'
  }
  return openTag
}

/**
 * 规范化 SVG XML（与 UTS 版本逻辑完全一致，确保全端解码尺寸与比例零差异）
 */
export function normalizeSvg(rawSvg, mode) {
  if (!rawSvg) {
    return ''
  }
  var svg = String(rawSvg).replace(/^\uFEFF/, '').trim()
  svg = svg.replace(/<!DOCTYPE[^>]*>/gi, '').trim()

  var svgStart = svg.search(/<svg[\s>]/i)
  if (svgStart < 0) {
    return ''
  }
  var tagEnd = svg.indexOf('>', svgStart)
  if (tagEnd < 0) {
    return ''
  }

  var openTag = svg.substring(svgStart, tagEnd + 1)
  var rest = svg.substring(tagEnd + 1)

  if (getTagAttribute(openTag, 'xmlns') === null) {
    openTag = setTagAttribute(openTag, 'xmlns', 'http://www.w3.org/2000/svg')
  }
  if (
    (svg.indexOf('xlink:href') >= 0 || openTag.indexOf('xlink:') >= 0) &&
    getTagAttribute(openTag, 'xmlns:xlink') === null
  ) {
    openTag = setTagAttribute(openTag, 'xmlns:xlink', 'http://www.w3.org/1999/xlink')
  }

  var rawViewBox = getTagAttribute(openTag, 'viewBox')
  var vbW = 0
  var vbH = 0
  if (rawViewBox) {
    var parts = rawViewBox.trim().split(/[\s,]+/)
    if (parts.length === 4) {
      var pw = parseFloat(parts[2])
      var ph = parseFloat(parts[3])
      if (!isNaN(pw) && !isNaN(ph) && pw > 0 && ph > 0) {
        vbW = pw
        vbH = ph
      }
    }
  }

  var attrW = parseSvgDimension(getTagAttribute(openTag, 'width'))
  var attrH = parseSvgDimension(getTagAttribute(openTag, 'height'))

  if (vbW <= 0 || vbH <= 0) {
    if (attrW > 0 && attrH > 0) {
      vbW = attrW
      vbH = attrH
    } else {
      vbW = 100
      vbH = 100
    }
    openTag = setTagAttribute(openTag, 'viewBox', '0 0 ' + vbW + ' ' + vbH)
  }

  var intrinsicW = vbW
  var intrinsicH = vbH
  var maxSide = intrinsicW > intrinsicH ? intrinsicW : intrinsicH
  if (maxSide > 0 && maxSide < 256) {
    var upScale = 256 / maxSide
    intrinsicW = Math.round(intrinsicW * upScale * 100) / 100
    intrinsicH = Math.round(intrinsicH * upScale * 100) / 100
  } else if (maxSide > 1024) {
    var downScale = 1024 / maxSide
    intrinsicW = Math.round(intrinsicW * downScale * 100) / 100
    intrinsicH = Math.round(intrinsicH * downScale * 100) / 100
  }

  openTag = setTagAttribute(openTag, 'width', String(intrinsicW))
  openTag = setTagAttribute(openTag, 'height', String(intrinsicH))
  openTag = setTagAttribute(
    openTag,
    'preserveAspectRatio',
    getPreserveAspectRatio(mode || 'aspectFit')
  )

  return svg.substring(0, svgStart) + openTag + rest
}

function transformSvgPaints(svgHtml, onColor, strokeWidthOverride) {
  if (!svgHtml) {
    return ''
  }
  var hasStrokeOverride =
    strokeWidthOverride !== null &&
    strokeWidthOverride !== undefined &&
    String(strokeWidthOverride).trim().length > 0
  var targetStrokeWidth = hasStrokeOverride ? String(strokeWidthOverride).trim() : ''

  function replaceCssColors(cssText) {
    var updated = cssText.replace(
      /(^|[\s{;])(fill|stroke|stop-color)(\s*:\s*)([^;}\r\n<]+)/gi,
      function (match, prefix, prop, sep, rawVal) {
        var parts = splitImportantSuffix(rawVal)
        var cleanVal = parts[0]
        var impSuffix = parts[1]
        if (!isReplaceablePaint(cleanVal)) {
          return match
        }
        return prefix + prop + sep + onColor(cleanVal) + impSuffix
      }
    )

    if (hasStrokeOverride) {
      updated = updated.replace(
        /(^|[\s{;])(stroke-width)(\s*:\s*)([^;}\r\n<]+)/gi,
        function (_match, prefix, prop, sep, rawVal) {
          var parts = splitImportantSuffix(rawVal)
          return prefix + prop + sep + targetStrokeWidth + parts[1]
        }
      )
    }
    return updated
  }

  function replaceTagAttrs(tagText) {
    var updated = tagText.replace(
      /([\s])(?:(fill|stroke|stop-color)(\s*=\s*)(['"])([^'"]*)\4|(style)(\s*=\s*)(['"])([^'"]*)\8)/gi,
      function (
        match,
        leadingSpace,
        paintProp,
        paintEq,
        paintQuote,
        paintVal,
        styleProp,
        styleEq,
        styleQuote,
        styleVal
      ) {
        var sp = leadingSpace || ' '
        if (paintProp) {
          if (!isReplaceablePaint(paintVal)) {
            return match
          }
          return (
            sp +
            paintProp +
            paintEq +
            paintQuote +
            onColor(String(paintVal).trim()) +
            paintQuote
          )
        }
        if (styleProp) {
          return (
            sp +
            styleProp +
            styleEq +
            styleQuote +
            replaceCssColors(styleVal || '') +
            styleQuote
          )
        }
        return match
      }
    )

    if (hasStrokeOverride) {
      updated = updated.replace(
        /([\s])(stroke-width)(\s*=\s*)(['"])([^'"]*)\4/gi,
        function (_match, sp, prop, eq, quote) {
          return sp + prop + eq + quote + targetStrokeWidth + quote
        }
      )
    }
    return updated
  }

  var chunks = []
  var pos = 0
  var len = svgHtml.length

  while (pos < len) {
    var lt = svgHtml.indexOf('<', pos)
    if (lt < 0) {
      chunks.push(svgHtml.substring(pos))
      break
    }
    if (lt > pos) {
      chunks.push(svgHtml.substring(pos, lt))
    }

    if (svgHtml.indexOf('<!--', lt) === lt) {
      var commentEnd = svgHtml.indexOf('-->', lt + 4)
      if (commentEnd < 0) {
        chunks.push(svgHtml.substring(lt))
        break
      }
      chunks.push(svgHtml.substring(lt, commentEnd + 3))
      pos = commentEnd + 3
      continue
    }

    if (
      svgHtml.indexOf('<![CDATA[', lt) === lt ||
      svgHtml.indexOf('<?', lt) === lt ||
      svgHtml.indexOf('<!', lt) === lt ||
      svgHtml.indexOf('</', lt) === lt
    ) {
      var isCdata = svgHtml.indexOf('<![CDATA[', lt) === lt
      var endMarker = isCdata ? ']]>' : '>'
      var closeIdx = svgHtml.indexOf(endMarker, lt + 2)
      if (closeIdx < 0) {
        chunks.push(svgHtml.substring(lt))
        break
      }
      var nextPos = closeIdx + endMarker.length
      chunks.push(svgHtml.substring(lt, nextPos))
      pos = nextPos
      continue
    }

    var maybeStyle = svgHtml.substring(lt, lt + 7).toLowerCase()
    if (
      maybeStyle.indexOf('<style') === 0 &&
      (maybeStyle.length < 7 || /[\s>]/.test(maybeStyle.charAt(6)))
    ) {
      var styleOpenEnd = svgHtml.indexOf('>', lt + 6)
      if (styleOpenEnd < 0) {
        chunks.push(svgHtml.substring(lt))
        break
      }
      var lowerRemaining = svgHtml.substring(styleOpenEnd + 1).toLowerCase()
      var relStyleClose = lowerRemaining.indexOf('</style>')
      if (relStyleClose < 0) {
        chunks.push(svgHtml.substring(lt))
        break
      }
      var styleContentStart = styleOpenEnd + 1
      var styleContentEnd = styleContentStart + relStyleClose
      var styleCloseEnd = styleContentEnd + 8

      chunks.push(svgHtml.substring(lt, styleContentStart))
      chunks.push(
        replaceCssColors(svgHtml.substring(styleContentStart, styleContentEnd))
      )
      chunks.push(svgHtml.substring(styleContentEnd, styleCloseEnd))
      pos = styleCloseEnd
      continue
    }

    var gt = svgHtml.indexOf('>', lt + 1)
    if (gt < 0) {
      chunks.push(svgHtml.substring(lt))
      break
    }
    chunks.push(replaceTagAttrs(svgHtml.substring(lt, gt + 1)))
    pos = gt + 1
  }

  return chunks.join('')
}

export function extractSvgColors(svgHtml) {
  var colors = []
  transformSvgPaints(
    svgHtml,
    function (originalColor) {
      colors.push(originalColor)
      return originalColor
    },
    null
  )
  return colors
}

export function extractUniqueSvgColors(svgHtml) {
  var all = extractSvgColors(svgHtml)
  var seen = Object.create(null)
  var unique = []
  for (var i = 0; i < all.length; i++) {
    var item = all[i]
    var key = normalizeColorKey(item)
    if (!seen[key]) {
      seen[key] = true
      unique.push(item)
    }
  }
  return unique
}

export function processSvg(rawSvg, options) {
  var opts = options || {}
  var normalizedBase = normalizeSvg(rawSvg, opts.mode || 'aspectFit')
  if (!normalizedBase) {
    return {
      svg: '',
      colors: [],
      uniqueColors: []
    }
  }

  var extractedColors = []
  var uniqueKeys = []
  var uniqueColors = []

  var singleColor =
    typeof opts.color === 'string' && opts.color.trim() ? opts.color.trim() : ''
  var multiColors = Array.isArray(opts.colors) ? opts.colors : []
  var hasMultiColors = multiColors.length > 0
  var isIndexMode = opts.colorMode === 'index'
  var colorMapInfo = buildNormalizedColorMap(opts.colorMap)
  var strokeWidthVal =
    opts.strokeWidth !== null &&
    opts.strokeWidth !== undefined &&
    String(opts.strokeWidth).trim() !== ''
      ? String(opts.strokeWidth).trim()
      : null

  var occurrenceIndex = 0

  var processed = transformSvgPaints(
    normalizedBase,
    function (originalColor) {
      extractedColors.push(originalColor)
      var normKey = normalizeColorKey(originalColor)
      var uniqueIdx = uniqueKeys.indexOf(normKey)
      if (uniqueIdx < 0) {
        uniqueIdx = uniqueKeys.length
        uniqueKeys.push(normKey)
        uniqueColors.push(originalColor)
      }

      var currentIdx = occurrenceIndex
      occurrenceIndex += 1

      if (colorMapInfo.hasAny && colorMapInfo.map[normKey]) {
        return colorMapInfo.map[normKey]
      }

      if (hasMultiColors) {
        var slot = isIndexMode ? currentIdx : uniqueIdx
        if (slot >= 0 && slot < multiColors.length) {
          var rawCandidate = multiColors[slot]
          if (typeof rawCandidate === 'string' && rawCandidate.trim()) {
            return rawCandidate.trim()
          }
        }
        return originalColor
      }

      if (singleColor) {
        return singleColor
      }

      if (normKey === 'currentcolor') {
        return '#000000'
      }

      return originalColor
    },
    strokeWidthVal
  )

  if (extractedColors.length === 0) {
    var fallbackFill = ''
    if (
      hasMultiColors &&
      typeof multiColors[0] === 'string' &&
      multiColors[0].trim()
    ) {
      fallbackFill = multiColors[0].trim()
    } else if (singleColor) {
      fallbackFill = singleColor
    }
    if (fallbackFill) {
      var svgStart = processed.search(/<svg[\s>]/i)
      if (svgStart >= 0) {
        var tagEnd = processed.indexOf('>', svgStart)
        if (tagEnd > svgStart) {
          var openTag = processed.substring(svgStart, tagEnd + 1)
          if (getTagAttribute(openTag, 'fill') === null) {
            var updatedOpenTag = setTagAttribute(openTag, 'fill', fallbackFill)
            processed =
              processed.substring(0, svgStart) +
              updatedOpenTag +
              processed.substring(tagEnd + 1)
          }
        }
      }
    }
  }

  return {
    svg: processed,
    colors: extractedColors,
    uniqueColors: uniqueColors
  }
}

export function colorizeSvg(svgHtml, options) {
  return processSvg(svgHtml, options).svg
}

export function decodeSvgDataUri(dataUri) {
  var commaIdx = dataUri.indexOf(',')
  if (commaIdx < 0) {
    return ''
  }
  var meta = dataUri.substring(0, commaIdx).toLowerCase()
  var payload = dataUri.substring(commaIdx + 1)
  if (meta.indexOf(';base64') >= 0) {
    return base64ToUtf8(payload)
  }
  try {
    return decodeURIComponent(payload)
  } catch (_e) {
    return payload
  }
}

export function clearSvgCache(src) {
  if (src) {
    delete svgTextCache[src]
  } else {
    svgTextCache = Object.create(null)
  }
}

function fetchSvgByRequest(url) {
  var resolvedUrl = url.indexOf('//') === 0 ? 'https:' + url : url
  return new Promise(function (resolve, reject) {
    uni.request({
      url: resolvedUrl,
      method: 'GET',
      dataType: 'text',
      success: function (res) {
        if (res.statusCode >= 200 && res.statusCode < 300 && typeof res.data === 'string') {
          resolve(res.data)
        } else {
          reject(new Error('[kaka-svg] HTTP ' + res.statusCode + ': ' + resolvedUrl))
        }
      },
      fail: function (err) {
        reject(
          new Error(
            '[kaka-svg] request failed: ' + ((err && err.errMsg) || String(err))
          )
        )
      }
    })
  })
}

function readSvgFromLocalFs(filePath) {
  return new Promise(function (resolve, reject) {
    // #ifdef WEB || H5
    fetchSvgByRequest(filePath).then(resolve).catch(reject)
    // #endif

    // #ifndef WEB
    // #ifndef H5
    // #ifdef APP-PLUS
    // #ifndef APP-HARMONY
    var isDirectPlusPath =
      filePath.indexOf('_www') === 0 ||
      filePath.indexOf('_doc') === 0 ||
      filePath.indexOf('_downloads') === 0 ||
      filePath.indexOf('file://') === 0
    var plusTarget = isDirectPlusPath
      ? filePath
      : '_www' + (filePath.charAt(0) === '/' ? filePath : '/' + filePath)
    plus.io.resolveLocalFileSystemURL(
      plusTarget,
      function (entry) {
        entry.file(
          function (file) {
            var reader = new plus.io.FileReader()
            reader.onloadend = function (e) {
              var text = e && e.target && e.target.result ? String(e.target.result) : ''
              resolve(text)
            }
            reader.onerror = function (err) {
              reject(
                new Error('[kaka-svg] FileReader error: ' + JSON.stringify(err || {}))
              )
            }
            reader.readAsText(file, 'utf-8')
          },
          function (err) {
            reject(new Error('[kaka-svg] entry.file failed: ' + JSON.stringify(err || {})))
          }
        )
      },
      function (err) {
        reject(
          new Error('[kaka-svg] resolveLocalFileSystemURL failed: ' + plusTarget + ' ' + JSON.stringify(err || {}))
        )
      }
    )
    // #endif
    // #endif

    // #ifdef MP || APP-HARMONY
    if (typeof uni.getFileSystemManager !== 'function') {
      fetchSvgByRequest(filePath).then(resolve).catch(reject)
      return
    }
    var fs = uni.getFileSystemManager()
    function tryAlternate(primaryErr) {
      var altPath = ''
      if (
        filePath.charAt(0) === '/' &&
        filePath.indexOf('//') !== 0 &&
        filePath.indexOf('://') < 0
      ) {
        altPath = filePath.substring(1)
      } else if (filePath.charAt(0) !== '/' && filePath.indexOf('://') < 0) {
        altPath = '/' + filePath
      }
      if (!altPath) {
        reject(primaryErr)
        return
      }
      fs.readFile({
        filePath: altPath,
        encoding: 'utf-8',
        success: function (res2) {
          resolve(typeof res2.data === 'string' ? res2.data : String(res2.data || ''))
        },
        fail: function () {
          reject(primaryErr)
        }
      })
    }

    fs.readFile({
      filePath: filePath,
      encoding: 'utf-8',
      success: function (res) {
        resolve(typeof res.data === 'string' ? res.data : String(res.data || ''))
      },
      fail: function (err) {
        tryAlternate(
          new Error(
            '[kaka-svg] readFile failed: ' + ((err && err.errMsg) || filePath)
          )
        )
      }
    })
    // #endif
    // #endif
    // #endif
  })
}

export function loadSvgSource(src, useCache) {
  var enableCache = useCache !== false
  var trimmed = String(src || '').replace(/^\uFEFF/, '').trim()
  if (!trimmed) {
    return Promise.resolve('')
  }

  if (trimmed.charAt(0) === '<') {
    return Promise.resolve(trimmed)
  }

  if (trimmed.toLowerCase().indexOf('data:image/svg+xml') === 0) {
    return Promise.resolve(decodeSvgDataUri(trimmed))
  }

  if (enableCache && svgTextCache[trimmed]) {
    return Promise.resolve(svgTextCache[trimmed])
  }

  if (enableCache && svgInflightMap[trimmed]) {
    return svgInflightMap[trimmed]
  }

  var isRemote =
    trimmed.indexOf('http://') === 0 ||
    trimmed.indexOf('https://') === 0 ||
    trimmed.indexOf('//') === 0

  var promise = (isRemote ? fetchSvgByRequest(trimmed) : readSvgFromLocalFs(trimmed))
    .then(function (content) {
      delete svgInflightMap[trimmed]
      if (enableCache && content) {
        svgTextCache[trimmed] = content
      }
      return content
    })
    .catch(function (err) {
      delete svgInflightMap[trimmed]
      return Promise.reject(err)
    })

  if (enableCache) {
    svgInflightMap[trimmed] = promise
  }
  return promise
}
