// Subtle line-art landmark silhouettes, drawn with currentColor.
const ART = {
  tower: (
    <>
      <path d="M52 76V28l6-12 6 12v48M50 28h16M54 40h8M24 76V56h10v20M70 76V60h14v16M10 76h100" />
      <circle cx="58" cy="46" r="3" />
    </>
  ),
  pagoda: (
    <>
      <path d="M58 76V58M44 58h28l-4-10H48zM48 48h20l-3-9H51zM52 39h12l-6-14zM30 76V62h10v14M78 76V62h12v14M10 76h100" />
    </>
  ),
  dome: (
    <>
      <path d="M30 76V50h60v26M36 50c0-18 48-18 48 0M60 28V18M48 76V62c0-8 24-8 24 0v14M10 76h100" />
    </>
  ),
  hall: (
    <>
      <path d="M22 76V44h76v32M14 44l46-16 46 16M36 76V58h8v18M56 76V58h8v18M76 76V58h8v18M10 76h100" />
    </>
  ),
  palace: (
    <>
      <path d="M20 76V48h80v28M44 48c0-16 32-16 32 0M60 32v-8M26 48v-8h8v8M86 48v-8h8v8M50 76V60c0-6 20-6 20 0v16M10 76h100" />
    </>
  ),
  temple: (
    <>
      <path d="M38 76V52h44v24M42 52c0-14 36-14 36 0M60 34V20l-6 8M52 76V64h16v12M24 76V62h10v14M88 76V62h10v14M10 76h100" />
    </>
  ),
  gopuram: (
    <>
      <path d="M40 76 46 24h28l6 52M43 60h34M45 46h30M47 34h26M52 24l8-10 8 10M52 76V64h16v12M14 76V60h14v16M92 76V60h14v16M8 76h104" />
    </>
  ),
  arch: (
    <>
      <path d="M30 76V36h60v40M30 36h60M44 76V54c0-12 32-12 32 0v22M36 36V28h48v8M10 76h100" />
    </>
  ),
}

function LandmarkArt({ kind }) {
  return (
    <svg
      className="lang-art"
      viewBox="0 0 120 80"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.3"
      strokeLinecap="round"
      strokeLinejoin="round"
      preserveAspectRatio="xMaxYMax meet"
      aria-hidden="true"
    >
      {ART[kind] || ART.arch}
    </svg>
  )
}

export default LandmarkArt
