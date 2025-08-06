import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useIsMobile, useIsTablet, useIsDesktop } from "@/hooks/use-mobile";

export function ResponsiveExample() {
  const isMobile = useIsMobile();
  const isTablet = useIsTablet();
  const isDesktop = useIsDesktop();
  const [activeTab, setActiveTab] = useState("mobile");

  return (
    <div className="p-4 space-y-6">
      {/* Method 1: Using Tailwind Responsive Classes */}
      <Card>
        <CardHeader>
          <CardTitle>Method 1: Tailwind Responsive Classes</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            <div className="bg-blue-100 p-4 rounded">
              <h3 className="font-bold">Mobile Layout</h3>
              <p className="text-sm">Single column on mobile</p>
            </div>
            <div className="bg-green-100 p-4 rounded">
              <h3 className="font-bold">Tablet Layout</h3>
              <p className="text-sm">Two columns on tablet</p>
            </div>
            <div className="bg-purple-100 p-4 rounded">
              <h3 className="font-bold">Desktop Layout</h3>
              <p className="text-sm">Three columns on desktop</p>
            </div>
          </div>
          
          <div className="flex flex-col sm:flex-row gap-2">
            <Button className="flex-1 sm:flex-none">Mobile Button</Button>
            <Button variant="outline" className="flex-1 sm:flex-none">Responsive Button</Button>
          </div>
        </CardContent>
      </Card>

      {/* Method 2: Using JavaScript Hooks */}
      <Card>
        <CardHeader>
          <CardTitle>Method 2: JavaScript Hooks</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <div className="flex items-center space-x-2">
              <span className="font-medium">Current Device:</span>
              <span className={`px-2 py-1 rounded text-xs ${
                isMobile ? 'bg-red-100 text-red-800' :
                isTablet ? 'bg-yellow-100 text-yellow-800' :
                'bg-green-100 text-green-800'
              }`}>
                {isMobile ? 'Mobile' : isTablet ? 'Tablet' : 'Desktop'}
              </span>
            </div>
            
            <div className="grid grid-cols-1 gap-2 text-sm">
              <div>Mobile: {isMobile ? '✅ Active' : '❌ Inactive'}</div>
              <div>Tablet: {isTablet ? '✅ Active' : '❌ Inactive'}</div>
              <div>Desktop: {isDesktop ? '✅ Active' : '❌ Inactive'}</div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Method 3: Conditional Rendering */}
      <Card>
        <CardHeader>
          <CardTitle>Method 3: Conditional Rendering</CardTitle>
        </CardHeader>
        <CardContent>
          {isMobile ? (
            <div className="space-y-4">
              <h3 className="font-bold text-lg">Mobile Layout</h3>
              <div className="space-y-2">
                <Button className="w-full">Full Width Button</Button>
                <Button variant="outline" className="w-full">Another Full Width Button</Button>
              </div>
              <p className="text-sm text-muted-foreground">
                This content only shows on mobile devices
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              <h3 className="font-bold text-lg">Desktop Layout</h3>
              <div className="flex space-x-2">
                <Button>Compact Button</Button>
                <Button variant="outline">Another Button</Button>
              </div>
              <p className="text-sm text-muted-foreground">
                This content only shows on desktop devices
              </p>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Method 4: Custom Breakpoints */}
      <Card>
        <CardHeader>
          <CardTitle>Method 4: Custom Breakpoints</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 mobile:grid-cols-2 tablet:grid-cols-3 laptop:grid-cols-4 gap-4">
            <div className="bg-red-50 p-3 rounded text-center">
              <div className="text-xs font-bold">Mobile</div>
              <div className="text-xs text-muted-foreground">Single column</div>
            </div>
            <div className="bg-orange-50 p-3 rounded text-center">
              <div className="text-xs font-bold">Small Mobile</div>
              <div className="text-xs text-muted-foreground">Two columns</div>
            </div>
            <div className="bg-yellow-50 p-3 rounded text-center">
              <div className="text-xs font-bold">Tablet</div>
              <div className="text-xs text-muted-foreground">Three columns</div>
            </div>
            <div className="bg-green-50 p-3 rounded text-center">
              <div className="text-xs font-bold">Laptop</div>
              <div className="text-xs text-muted-foreground">Four columns</div>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
} 