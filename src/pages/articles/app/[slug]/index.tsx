import { useParams, useSearchParams } from "react-router-dom";
import { Spin } from "antd";
import ArticleWithTOC from "../../../../components/ui/ArticleWithTOC.tsx";
import axios from "axios";
import { API_BASE_URL } from "../../../../consts.ts";
import { useQuery } from "@tanstack/react-query";

export default function ArticleDetails() {
  const { slug } = useParams();
  const [searchParams] = useSearchParams();
  const token = searchParams.get("token");
  const api = axios.create({
    baseURL: `${API_BASE_URL}/api/`,
    withCredentials: true,
  });
  api.interceptors.request.use((config) => {
    if (token) config.headers["Authorization"] = `Bearer ${token}`;
    return config;
  });
  const { isLoading, data: article = {} } = useQuery({
    queryKey: ["get-article-app", slug, "get"],
    queryFn: async () => {
      try {
        return (await api.get(`/articles/${slug}`)).data.data;
      } catch (err: any) {
        throw err;
      }
    },
    enabled: !!slug && slug.trim().length > 0,
    staleTime: 0,
    refetchOnMount: true,
  });
  console.log("👉 ~ ArticleDetails ~ article:", article);
  // const _CAN = useCan()

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-full w-full">
        <Spin />
      </div>
    );
  }

  return (
    <>
      {article && Object.keys(article).length && (
        <>
          <div className=" bg-white p-3">
            <h1 className="text-3xl my-4 font-bold text-center">
              {article.title}
            </h1>
          </div>
          <div className="m-auto max-w-6xl">
            <ArticleWithTOC article={article} />
          </div>
        </>
      )}
    </>
  );
}
