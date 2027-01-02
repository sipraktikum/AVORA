import Sambutan from "../Sambutan";

export default function LayoutMahasiswa({ children }: { children: React.ReactNode }) {
  return <div className="md:pl-56"><Sambutan />{children}</div>;
}
