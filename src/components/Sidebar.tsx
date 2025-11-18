import { NavLink } from "react-router-dom";
import { cn } from "@/lib/utils";
import { 
  Truck, 
  ClipboardCheck, 
  FileText, 
  BarChart3,
  ShoppingCart,
  Package,
  Users,
  Building2,
  Scale,
  Settings,
  Camera,
  TestTube,
  Calculator
} from "lucide-react";
import { useAppSelector } from "@/store/hooks";

interface SidebarProps {
  onNavigate?: () => void;
}

const getNavigationSections = (userRole: string) => {
  // Brokers can see All Orders and Broker Deductions
  if (userRole === 'BROKER') {
    return [
      {
        title: "ORDERS",
        items: [
          { name: "All Orders", path: "/all-orders", icon: ShoppingCart }
        ]
      },
      {
        title: "DEDUCTIONS",
        items: [
          { name: "Broker Deductions", path: "/broker-deduction", icon: Calculator }
        ]
      }
    ];
  }

  // Accountants can see Truck In, Truck Out, and PO Comparison
  if (userRole === 'ACCOUNTANT') {
    return [
      {
        title: "SCANNING",
        items: [
          { name: "Truck In", path: "/truck-in", icon: Truck },
          { name: "Truck Out", path: "/truck-out", icon: Truck }
        ]
      },
      {
        title: "REPORTS",
        items: [
          { name: "PO Comparison", path: "/po-comparison", icon: BarChart3 }
        ]
      }
    ];
  }

  // Weight Operators can see Truck In, Truck Out, and QA Panel
  if (userRole === 'WEIGHT_OPERATOR') {
    return [
      {
        title: "SCANNING",
        items: [
          { name: "Truck In", path: "/truck-in", icon: Truck },
          { name: "Truck Out", path: "/truck-out", icon: Truck }
        ]
      },
      {
        title: "QUALITY CONTROL",
        items: [
          { name: "QA Panel", path: "/qa-panel", icon: ClipboardCheck }
        ]
      }
    ];
  }

  // Admin-specific navigation
  if (userRole === 'ADMIN') {
    return [
      {
        title: "SCANNING",
        items: [
          { name: "Truck In", path: "/truck-in", icon: Truck },
          { name: "Truck Out", path: "/truck-out", icon: Truck }
        ]
      },
      {
        title: "QUALITY CONTROL", 
        items: [
          { name: "QA Panel", path: "/qa-panel", icon: ClipboardCheck }
        ]
      },
      {
        title: "ORDERS & REPORT",
        items: [
          { name: "All Orders", path: "/all-orders", icon: ShoppingCart },
          { name: "PO Comparison", path: "/po-comparison", icon: BarChart3 }
        ]
      },
      {
        title: "TESTING & DIAGNOSTICS",
        items: [
          { name: "Camera Test", path: "/camera-test", icon: Camera },
          { name: "Weighbridge Test", path: "/weighbridge-test", icon: Scale }
        ]
      },
      {
        title: "ADMIN MANAGEMENT",
        items: [
          { name: "Users", path: "/user-management", icon: Users },
          { name: "Brokers", path: "/broker-management", icon: Building2 },
          { name: "Parties", path: "/party-management", icon: FileText },
          { name: "Suppliers", path: "/supplier-management", icon: Building2 },
          { name: "Products", path: "/product-management", icon: Package },
          { name: "Settings", path: "/settings", icon: Settings }
        ]
      }
    ];
  }

  // All other roles see full navigation (without admin management)
  return [
    {
      title: "SCANNING",
      items: [
        { name: "Truck In", path: "/truck-in", icon: Truck },
        { name: "Truck Out", path: "/truck-out", icon: Truck }
      ]
    },
    {
      title: "QUALITY CONTROL", 
      items: [
        { name: "QA Panel", path: "/qa-panel", icon: ClipboardCheck }
      ]
    },
    {
      title: "ORDERS & REPORT",
      items: [
        { name: "All Orders", path: "/all-orders", icon: ShoppingCart },
        { name: "PO Comparison", path: "/po-comparison", icon: BarChart3 }
      ]
    },
    {
      title: "MANAGEMENT",
      items: [
        { name: "Products", path: "/product-management", icon: Package }
      ]
    }
  ];
};

export function Sidebar({ onNavigate }: SidebarProps) {
  const { user } = useAppSelector((state) => state.auth);
  const userRole = user?.role || 'USER';
  
  const handleNavigation = () => {
    if (onNavigate) {
      onNavigate();
    }
  };

  const navigationSections = getNavigationSections(userRole);

  return (
    <div className="w-64 bg-card border-r border-border h-screen flex flex-col">
      <div className="p-6 border-b border-border">
        <h1 className="text-xl font-bold text-foreground">Order Placement System</h1>
      </div>
      
      <nav className="flex-1 overflow-y-auto p-4">
        {navigationSections.map((section) => (
          <div key={section.title} className="mb-6">
            <h3 className="text-sm font-semibold text-muted-foreground uppercase tracking-wider mb-3">
              {section.title}
            </h3>
            <ul className="space-y-1">
              {section.items.map((item) => (
                <li key={item.path}>
                  <NavLink
                    to={item.path}
                    onClick={handleNavigation}
                    className={({ isActive }) =>
                      cn(
                        "flex items-center px-3 py-2 text-sm font-medium rounded-md transition-colors",
                        isActive
                          ? "bg-primary text-primary-foreground"
                          : "text-foreground hover:bg-accent hover:text-accent-foreground"
                      )
                    }
                  >
                    <item.icon className="mr-3 h-4 w-4" />
                    {item.name}
                  </NavLink>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </nav>
    </div>
  );
}