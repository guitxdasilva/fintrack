"use client";

import Link from "next/link";
import Image from "next/image";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard,
  ArrowLeftRight,
  Tag,
  Target,
  CreditCard,
  PiggyBank,
  TrendingUp,
  CircleHelp,
} from "lucide-react";
import {
  Sidebar as ShadcnSidebar,
  SidebarContent,
  SidebarGroup,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarRail,
  useSidebar,
} from "@/common/components/ui/sidebar";

const navItems = [
  {
    title: "Dashboard",
    url: "/dashboard",
    icon: LayoutDashboard,
    tourId: "nav-dashboard",
  },
  {
    title: "Transações",
    url: "/transactions",
    icon: ArrowLeftRight,
    tourId: "nav-transactions",
  },
  {
    title: "Categorias",
    url: "/categories",
    icon: Tag,
    tourId: "nav-categories",
  },
  {
    title: "Cartões",
    url: "/cards",
    icon: CreditCard,
    tourId: "nav-cards",
  },
  {
    title: "Orçamento",
    url: "/budget",
    icon: PiggyBank,
    tourId: "nav-budget",
  },
  {
    title: "Projeção",
    url: "/projection",
    icon: TrendingUp,
    tourId: "nav-projection",
  },
  {
    title: "Metas",
    url: "/goals",
    icon: Target,
    tourId: "nav-goals",
  },
  {
    title: "Ajuda",
    url: "/help",
    icon: CircleHelp,
    tourId: "nav-help",
  },
];

export function AppSidebar({ ...props }: React.ComponentProps<typeof ShadcnSidebar>) {
  const pathname = usePathname();
  const { state, isMobile, setOpenMobile } = useSidebar();
  const isCollapsed = state === "collapsed";
  // On mobile the sidebar is an overlay: close it once a page is picked
  const closeOnMobile = () => {
    if (isMobile) setOpenMobile(false);
  };

  return (
    <ShadcnSidebar collapsible="icon" {...props} data-tour="sidebar">
      <SidebarHeader>
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton size="lg" asChild>
              <Link href="/dashboard" onClick={closeOnMobile}>
                {isCollapsed ? (
                  <Image
                    src="/finplanix_icon_transparent.png"
                    alt="Finplanix"
                    width={32}
                    height={32}
                    className="h-8 w-8"
                  />
                ) : (
                  <Image
                    src="/finplanix_name_icon.png"
                    alt="Finplanix"
                    width={200}
                    height={48}
                    className="h-12 w-auto"
                  />
                )}
              </Link>
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarHeader>

      <SidebarContent>
        <SidebarGroup>
          <SidebarGroupLabel>Menu</SidebarGroupLabel>
          <SidebarMenu>
            {navItems.map((item) => {
              const isActive = pathname === item.url || pathname?.startsWith(item.url + "/");
              return (
                <SidebarMenuItem key={item.url} data-tour={item.tourId}>
                  <SidebarMenuButton asChild tooltip={item.title} isActive={isActive}>
                    <Link href={item.url} onClick={closeOnMobile}>
                      <item.icon />
                      <span>{item.title}</span>
                    </Link>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              );
            })}
          </SidebarMenu>
        </SidebarGroup>
      </SidebarContent>

      <SidebarRail />
    </ShadcnSidebar>
  );
}
