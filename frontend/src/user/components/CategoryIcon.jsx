// Small line icons for the main category tabs on the home header.
const PATHS = {
  news: 'M4 5h13v14H6a2 2 0 0 1-2-2zM17 9h3v8a2 2 0 0 1-3 1.700M7 9h7M7 12h7M7 15h4',
  'my-places': 'M12 21s7-6.200 7-11a7 7 0 0 0-14 0c0 4.800 7 11 7 11zM12 12.500a2.500 2.500 0 1 0 0-5 2.500 2.500 0 0 0 0 5z',
  'arts-entertainment': 'M3 9h18v11H3zM3 9l2-5 4 1-2 4M9 5l5 1-2 3M14 6l5 1-1 2',
  'health-lifestyle': 'M12 20s-8-4.800-8-11a4.500 4.500 0 0 1 8-2.800A4.500 4.500 0 0 1 20 9c0 6.200-8 11-8 11z',
  'tech-auto': 'M7 7h10v10H7zM10 3v4M14 3v4M10 17v4M14 17v4M3 10h4M3 14h4M17 10h4M17 14h4',
  opinion: 'M4 5h16v11H9l-5 4zM8 9h8M8 12h5',
}

function CategoryIcon({ id }) {
  return (
    <svg
      viewBox="0 0 24 24"
      width="18"
      height="18"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.9"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d={PATHS[id] || PATHS.news} />
    </svg>
  )
}

export default CategoryIcon
