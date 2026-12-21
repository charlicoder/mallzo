import { notFound } from "next/navigation";

// Deeper unknown URLs get the site's own 404 page (there is no root layout above [lang] to render one).
export default function Unknown() {
  notFound();
}
