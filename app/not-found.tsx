import Link from "next/link";
import { Page } from "@/components/layout/Page";

export default function NotFound() {
  return (
    <Page title="Off the board" intro="There is no page at this address.">
      <Link href="/" className="btn btn-primary">
        Back to Chessillion
      </Link>
    </Page>
  );
}
