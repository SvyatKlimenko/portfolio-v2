import HomeView from "@/components/HomeView";
import { getHome } from "@/lib/home";
import { getProjects } from "@/lib/projects";
export default async function Home() {
  const [home, projects] = await Promise.all([getHome(), getProjects()]);
  return <HomeView home={home} projects={projects} />;
}
