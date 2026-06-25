import { Layout } from "@/components/layout";
import { useListMaps, useDeleteMap } from "@workspace/api-client-react";
import { Card, CardContent, CardHeader, CardTitle, CardFooter } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Link } from "wouter";
import { Trash2, ExternalLink, Loader2, Map as MapIcon } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

export default function Library() {
  const { data: maps, isLoading, refetch } = useListMaps();
  const deleteMutation = useDeleteMap();
  const { toast } = useToast();

  const handleDelete = (id: number) => {
    if (confirm("Are you sure you want to delete this map?")) {
      deleteMutation.mutate({ id }, {
        onSuccess: () => {
          toast({ title: "Map deleted" });
          refetch();
        }
      });
    }
  };

  return (
    <Layout>
      <div className="p-8 h-full overflow-auto">
        <h1 className="text-3xl font-bold mb-8 text-foreground">My Library</h1>
        
        {isLoading ? (
          <div className="flex items-center justify-center h-64">
            <Loader2 className="w-8 h-8 animate-spin text-primary" />
          </div>
        ) : maps && maps.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
            {maps.map((map) => (
              <Card key={map.id} className="glass border-white/10 bg-background/40 hover:border-primary/50 transition-colors flex flex-col">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <MapIcon className="w-5 h-5 text-primary" />
                    <span className="truncate">{map.title}</span>
                  </CardTitle>
                </CardHeader>
                <CardContent className="flex-1">
                  <p className="text-sm text-muted-foreground">
                    Root topic: {map.rootTopic || "Unknown"}
                  </p>
                  <p className="text-xs text-muted-foreground/50 mt-2">
                    {new Date(map.createdAt).toLocaleDateString()}
                  </p>
                </CardContent>
                <CardFooter className="flex justify-between gap-2 border-t border-white/10 pt-4">
                  <Button asChild variant="ghost" size="sm" className="w-full text-primary hover:bg-primary/20">
                    <Link href={`/map/${map.id}`}>
                      <ExternalLink className="w-4 h-4 mr-2" />
                      Open
                    </Link>
                  </Button>
                  <Button 
                    variant="ghost" 
                    size="sm" 
                    className="text-destructive hover:bg-destructive/20"
                    onClick={() => handleDelete(map.id)}
                    disabled={deleteMutation.isPending}
                  >
                    <Trash2 className="w-4 h-4" />
                  </Button>
                </CardFooter>
              </Card>
            ))}
          </div>
        ) : (
          <div className="text-center py-20">
            <MapIcon className="w-16 h-16 mx-auto text-muted-foreground/30 mb-4" />
            <h2 className="text-xl font-semibold mb-2">No saved maps yet</h2>
            <p className="text-muted-foreground mb-6">Start exploring to build your knowledge library.</p>
            <Button asChild>
              <Link href="/">Explore Now</Link>
            </Button>
          </div>
        )}
      </div>
    </Layout>
  );
}
