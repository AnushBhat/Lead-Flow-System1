import { useQuery } from "@tanstack/react-query";
import { User } from "@shared/schema";
import { getUsers } from "@/lib/storage";

export function useUsers() {
  return useQuery({
    queryKey: ["users"],
    queryFn: () => getUsers() as User[],
    staleTime: Infinity, // Users don't change often
  });
}
