import { createNavigation } from "next-intl/navigation";
import { routing } from "./routing";

// Dil prefiksini özü əlavə edən Link və yönləndirmə funksiyaları.
export const { Link, redirect, usePathname, useRouter, getPathname } = createNavigation(routing);
