import { auth } from "../_lib/auth";

export const metadata = {
  title: "Account",
};

const session = await auth();
const name = session?.user?.name?.split(" ")[0];

function page() {
  return (
    <h2 className="font-semibold text-2xl text-accent-400 mb-7">
      Welcome, {name}
    </h2>
  );
}

export default page;
