import { articles } from "./library.js";
export const bands = { junior: "G9–G10", senior: "G11–G12" };
export const suggestions = {
  junior: ["我该怎么准备标化考试？", "如何做高中选课计划？", "怎么开始记录课外活动？", "怎么比较夏校项目？"],
  senior: ["G11 到 G12 的申请时间线是什么？", "如何准备文书和推荐信？", "如何比较不同目的地的院校？", "我该怎么准备标化考试？"]
};
export function findAnswer(question, band, country, context) {
  const query = question.normalize("NFKC").toLowerCase();
  const timely = /费用|学费|截止|政策|多少钱|哪一天|录取率|分数线|最新|20[0-9]{2}年|是否接受|要不要提交/.test(query);
  if (timely) return { reason: "目前资料库没有可核实的适用年份与更新日期。请以院校官网为准。" };
  const eligible = articles.filter(article => !band || article.bands.includes(band));
  const matching = eligible.map(article => ({
    article, score: article.keywords.filter(word => query.includes(word.toLowerCase()))
      .reduce((score, word) => score + word.length, 0)
  })).filter(result => result.score > 0).sort((left, right) => right.score - left.score);
  const followUp = /^(怎么做|具体怎么做|能展开说说吗|接下来呢|下一步是什么|第一步是什么)[？?。！!]*$/.test(query);
  const result = matching[0]?.article ?? (followUp ? eligible.find(article => article.id === context) : undefined);
  if (!result) return { reason: "目前没有找到与你的问题和学段设置匹配的条目。" };
  const countrySpecific = /美国|英国|加拿大|澳大利亚|新加坡|香港/.test(query);
  if (countrySpecific && result.id !== "destinations") return { reason: "现有条目只有通用准备信息，无法核实该目的地的具体要求。" };
  return {
    article: result,
    intro: country ? "可把以下通用步骤应用到你选择的目的地，并从当地院校官网核对具体要求。" : result.summary
  };
}
