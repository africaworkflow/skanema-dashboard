// Page du livreur : lien privé envoyé par le marchand, jamais indexé ni transmis à un autre site
export const metadata = {
  title   : 'Course',
  robots  : { index: false, follow: false },
  referrer: 'no-referrer',
}

export default function CourseLayout({ children }) {
  return children
}
