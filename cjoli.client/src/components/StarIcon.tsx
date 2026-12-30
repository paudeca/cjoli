// my team. Same drawing as the star of the mobile app
const StarIcon = ({ isEmpty }: { isEmpty?: boolean }) => (
  <svg
    viewBox="0 0 24 24"
    aria-hidden
    className="inline-block size-[1.25em] shrink-0"
    fill={isEmpty ? "none" : "currentColor"}
    stroke="currentColor"
    strokeWidth="2.2"
    strokeLinejoin="round"
  >
    <path d="M12.0 4.0L14.5 9.1L20.2 9.9L16.1 13.9L17.1 19.6L12.0 16.9L6.9 19.6L7.9 13.9L3.8 9.9L9.5 9.1Z" />
  </svg>
);

export default StarIcon;
