import { adminApi, readJson } from "../../../lib/content";
import { readPortfolio, savePortfolio } from "../../../lib/portfolio";
export function GET(req:Request) {
  return adminApi(req,readPortfolio);
}
export function PUT(req:Request) {
  return adminApi(req,async()=>savePortfolio(await readJson(req)));
}
