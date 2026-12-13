import { SECRET_PRIME, modPrime, solveModularSystem } from '../utils/secretSharing'
import { useEffect, useMemo, useRef, useState } from 'react'
import type { ChangeEvent } from 'react'
import type { Page } from '../types'
import { formatNumber } from '../utils/matrix'

type CaseId = 'graphics' | 'pca' | 'search' | 'least-squares' | 'markov' | 'svd' | 'secret-sharing'

type CaseGuide = {
  knowledge: string
  action: string
  question: string
  input: string
  output: string
  steps: [string, string, string]
  observe: string
  challenge: string
}

type ProjectMeta = {
  role: string
  client: string
  mission: string
  deliverable: string
  duration: string
  level: string
  outcomes: [string, string, string]
  hypotheses: [string, string, string]
  evidencePrompts: [string, string, string]
}

const cases: Record<CaseId, { page: Page; no: string; tag: string; title: string; summary: string; accent: string; formula: string; background: string[]; problem: string[]; modeling: Array<{ title: string; text: string; formula?: string }>; model: { variables: string[]; assumptions: string[]; equation: string; explanation: string }; example: { title: string; intro: string; facts: string[]; takeaway: string }; solution: string[]; conclusion: string }> = {
  graphics: {
    page: 'case-graphics', no: '01', tag: '计算机图形学', title: '用矩阵构建屏幕中的三维世界', summary: '从模型坐标到屏幕像素，解释游戏引擎如何用矩阵完成移动、旋转、缩放与投影。', accent: 'case-blue', formula: 'pₛ = P · V · M · pₘ',
    background: ['三维模型由大量顶点组成，每个顶点最初位于模型自己的局部坐标系。', '场景渲染必须把这些顶点依次转换到世界坐标、相机坐标和屏幕坐标，而且每一帧都要重复完成。'],
    problem: ['如何用统一方法表示平移、旋转和缩放？', '如何组合多次变换，同时保持正确的执行顺序？', '如何把三维点投影到二维屏幕，并保留近大远小的透视效果？'],
    modeling: [{ title: '齐次坐标', text: '把三维点扩展为四维向量 [x, y, z, 1]ᵀ，使平移也能写成矩阵乘法。', formula: 'p = [x, y, z, 1]ᵀ' }, { title: '模型矩阵 M', text: '将缩放 S、旋转 R 和平移 T 按顺序组合，得到 M = TRS。', formula: 'p_world = M p_model' }, { title: '观察与投影', text: '观察矩阵 V 把世界转换到相机坐标；投影矩阵 P 再完成透视投影。', formula: 'p_clip = PVMp' }],
    model: { variables: ['pₘ：模型局部坐标中的齐次顶点', 'M：模型到世界坐标的 4 × 4 变换矩阵', 'V：世界到相机坐标的观察矩阵', 'P：相机到裁剪空间的投影矩阵'], assumptions: ['同一个刚体的所有顶点共享同一组 M、V、P', '矩阵乘法从右向左执行，顺序不能交换', '透视除法在裁剪坐标计算完成后进行'], equation: 'p_ndc = (PVMpₘ) / w', explanation: '先用 M 放置物体，再用 V 把相机移动等价为移动整个世界，最后用 P 引入透视。所得齐次坐标除以第四分量 w，才得到可映射到屏幕的标准化坐标。' },
    example: { title: '把一个立方体投影到屏幕', intro: '下面把边长为 2 的立方体绕 y 轴旋转，再从相机位置进行透视投影。调节参数即可观察矩阵如何同时控制全部顶点。', facts: ['输入：8 个三维顶点', '变换：旋转、缩放、透视投影', '输出：屏幕上的 12 条投影边'], takeaway: '顶点本身不需要逐个重写；只要更新矩阵，整个模型就会保持结构一致地运动。' },
    solution: ['为物体构造缩放、旋转和平移矩阵，并按从右到左的顺序相乘。', '将模型矩阵与相机观察矩阵、透视投影矩阵预先组合。', '对每个顶点执行一次矩阵—向量乘法，再进行透视除法得到屏幕坐标。', 'GPU 并行处理大量顶点，因此可以实时渲染复杂场景。'],
    conclusion: '矩阵把不同类型的空间变换统一成同一种运算。改变一个矩阵，就能同时、稳定地改变整个模型。'
  },
  pca: {
    page: 'case-pca', no: '02', tag: '数据科学 · PCA', title: '从高维数据中提取主要方向', summary: '以主成分分析为例，理解特征值与特征向量如何用于降维、压缩和数据可视化。', accent: 'case-violet', formula: 'Cq = λq',
    background: ['现实数据经常包含几十到上千个特征，例如图像像素、传感器读数或用户行为指标。', '特征之间常有相关性，直接建模会增加计算量，也难以观察数据结构。'],
    problem: ['能否用更少的变量表示数据，同时尽量少损失信息？', '哪些方向承载了最大的变化，哪些方向只是噪声？', '如何把高维数据投影到二维或三维进行可视化？'],
    modeling: [{ title: '中心化', text: '对每个特征减去均值，让数据云的中心移动到原点。', formula: 'Xc = X − μ' }, { title: '协方差矩阵', text: '用协方差矩阵描述各特征共同变化的方式。', formula: 'C = XcᵀXc / (n−1)' }, { title: '特征分解', text: 'C 的特征向量给出主方向，特征值表示对应方向上的方差大小。', formula: 'Cqᵢ = λᵢqᵢ' }],
    model: { variables: ['X ∈ ℝⁿˣᵈ：n 个样本、d 个特征的数据矩阵', 'μ：每个特征的样本均值', 'C：d × d 协方差矩阵', 'Wₖ：由前 k 个单位特征向量组成的投影矩阵'], assumptions: ['使用欧氏距离衡量样本差异', '主要信息由方差较大的方向承载', '特征已中心化；量纲差异明显时还需标准化'], equation: 'Z = XcWₖ，X̂ = ZWₖᵀ', explanation: 'C 是实对称半正定矩阵，因此存在一组正交特征向量。最大化投影方差 qᵀCq 且约束 ‖q‖=1，会得到 Cq=λq；选取最大的 k 个 λ，就得到最小化平方重构误差的 k 维子空间。' },
    example: { title: '用一条主轴概括二维数据', intro: '把一组相关的二维观测看作数据云。PCA 会寻找方差最大的方向，并把样本投影到这条主轴上。', facts: ['输入：12 个二维样本', '模型：2 × 2 协方差矩阵', '输出：主方向与方差贡献率'], takeaway: '主成分不是原有某一个特征，而是原特征的线性组合；它保留数据变化最明显的方向。' },
    solution: ['标准化或中心化原始数据，避免均值和量纲影响方向。', '计算协方差矩阵 C，并求出全部特征值与特征向量。', '按照特征值从大到小排序，选择前 k 个特征向量构成投影矩阵 W。', '计算 Z = XcW，把每条样本转换为 k 维表示。', '用累计方差贡献率判断 k 是否保留了足够信息。'],
    conclusion: 'PCA 不是随意删除特征，而是重新选择坐标轴：新坐标轴依次对准数据变化最明显的方向。'
  },
  search: {
    page: 'case-search', no: '03', tag: '搜索与推荐', title: '把语义相似度转化为空间距离', summary: '了解搜索系统如何把文本、商品和用户编码成向量，并用相似度寻找相关内容。', accent: 'case-cyan', formula: 'cos(a,b) = a·b / ‖a‖‖b‖',
    background: ['关键词完全相同并不代表含义相同，而表达不同的两句话也可能语义接近。', '现代搜索和推荐系统需要理解内容，而不只是比较字符串。'],
    problem: ['如何把文本、图片、商品或用户表示成可计算的统一形式？', '如何定义“相似”，使语义接近的对象排在一起？', '面对数百万候选项，如何快速找到最接近的结果？'],
    modeling: [{ title: '向量表示', text: '编码模型把每个对象映射为高维向量，向量的方向和位置承载语义。', formula: 'item → v ∈ ℝᵈ' }, { title: '余弦相似度', text: '归一化后使用内积衡量夹角；夹角越小，相似度越高。', formula: 'sim(a,b) = âᵀb̂' }, { title: '最近邻搜索', text: '把检索问题转化为高维空间中的最近邻问题，并建立向量索引。', formula: 'arg maxᵢ sim(q,vᵢ)' }],
    model: { variables: ['q ∈ ℝᵈ：查询的嵌入向量', 'vᵢ ∈ ℝᵈ：第 i 个候选内容向量', 'sᵢ：查询与候选的余弦相似度', 'k：需要返回的候选数量'], assumptions: ['查询与候选由同一个编码器映射到同一向量空间', '向量方向表示语义，长度不作为主要相关性依据', '近邻索引的近似误差可换取显著速度提升'], equation: 'sᵢ = qᵀvᵢ / (‖q‖₂‖vᵢ‖₂)，TopK(s)', explanation: '单位化后，余弦相似度等于内积，也等价于比较向量夹角。系统先在向量索引中召回相似候选，再使用业务特征进行重排；向量检索解决“语义接近”，重排解决“最终是否值得展示”。' },
    example: { title: '为一个查询排列候选内容', intro: '用两个可观察的语义维度模拟向量检索。系统计算查询与每个候选向量的余弦相似度，并实时重新排序。', facts: ['输入：查询向量 q', '度量：归一化向量的内积', '输出：按相似度排列的候选项'], takeaway: '余弦相似度比较的是方向而不是绝对长度，因此更适合衡量内容的语义倾向是否一致。' },
    solution: ['使用同一个编码模型生成查询向量和候选内容向量。', '对向量进行单位化，使内积等价于余弦相似度。', '离线建立近似最近邻索引，减少逐个比较的计算量。', '在线检索最相近的一批候选项，再结合时间、质量和用户偏好重新排序。'],
    conclusion: '向量空间把抽象的“语义接近”变成了可以排序的数值，让搜索从词语匹配进化为含义匹配。'
  },
  'least-squares': {
    page: 'case-least-squares', no: '04', tag: '统计建模 · 最小二乘', title: '从带噪观测中拟合最可靠的规律', summary: '当方程组没有精确解时，用投影和正规方程找到总体误差最小的近似解。', accent: 'case-orange', formula: 'β̂ = (XᵀX)⁻¹Xᵀy',
    background: ['实验测量、销量预测和传感器标定都会产生带噪数据，多个观测点通常不会恰好落在同一条直线上。', '此时 Xβ=y 是超定方程组，未知数少于方程数量，通常不存在同时满足全部方程的精确解。'],
    problem: ['怎样定义一条“最接近”所有观测点的直线？', '如何从几何投影推导可计算的矩阵方程？', '怎样量化拟合误差并判断参数是否合理？'],
    modeling: [{title:'设计矩阵',formula:'X=[1,x]',text:'每个样本形成一行 [1,xᵢ]，参数向量 β=[b,m]ᵀ 分别表示截距和斜率。'},{title:'残差向量',formula:'r=y−Xβ',text:'预测值 Xβ 与观测 y 的差构成残差；目标是让残差平方和最小。'},{title:'正交投影',formula:'Xᵀr=0',text:'最优残差必须垂直于 X 的列空间，因此 y 在列空间上的投影就是 Xβ̂。'}],
    model: {variables:['X ∈ ℝⁿˣᵖ：设计矩阵','y ∈ ℝⁿ：观测向量','β ∈ ℝᵖ：待估参数','r=y−Xβ：残差'],assumptions:['参数通过线性组合影响输出','用残差平方和衡量整体误差','X 的列向量线性无关时参数解唯一'],equation:'minβ ‖y−Xβ‖₂² ⇒ XᵀXβ̂=Xᵀy',explanation:'对目标函数求导并令梯度为零，得到正规方程。几何上，Xβ̂ 是 y 到 X 列空间的正交投影；若 XᵀX 不可逆，应改用 QR 分解或 SVD 求最小范数解。'},
    example:{title:'用一条直线拟合实验数据',intro:'拖动斜率和截距观察残差变化，也可以一键计算最小二乘解。虚线表示每个观测到拟合直线的残差。',facts:['输入：8 组带噪观测','未知量：斜率 m 与截距 b','目标：残差平方和 SSE 最小'],takeaway:'最优直线不必穿过所有点；它使残差向量与常数列、x 列都正交。'},
    solution:['建立设计矩阵 X 和观测向量 y。','计算 XᵀX 与 Xᵀy，检查列是否线性无关。','通过正规方程、QR 分解或 SVD 求 β̂。','计算残差 r、SSE 和决定系数，分析拟合质量。'],
    conclusion:'最小二乘把“尽量接近”严格定义为正交投影，是回归、参数估计和数据拟合的共同基础。'
  },
  markov: {
    page:'case-markov',no:'05',tag:'随机过程 · 马尔可夫链',title:'用状态转移矩阵预测长期趋势',summary:'把群体在不同状态之间的流动写成矩阵迭代，并通过特征向量求长期稳定分布。',accent:'case-green',formula:'xₜ₊₁ = Pxₜ',
    background:['用户留存、品牌切换、人口迁移和天气变化都可以描述为有限状态之间的随机转移。','只要下一时刻只依赖当前状态，就能用一个固定转移矩阵重复推进系统。'],
    problem:['如何从转移概率预测若干步后的状态比例？','系统会不会趋于稳定，稳定比例是多少？','转移概率改变时，长期结果如何变化？'],
    modeling:[{title:'状态向量',formula:'xₜ=[p₁,…,pₙ]ᵀ',text:'每个分量是处于某状态的比例，所有分量非负且总和为 1。'},{title:'转移矩阵',formula:'P=[pᵢⱼ]',text:'第 j 列描述从状态 j 流向各状态的概率，因此每列元素之和为 1。'},{title:'稳态分布',formula:'Pπ=π',text:'长期不再变化的分布是特征值 1 对应的单位化特征向量。'}],
    model:{variables:['xₜ：第 t 期状态概率向量','P：列随机转移矩阵','π：稳态概率向量','t：离散时间步数'],assumptions:['下一期只依赖当前状态','转移概率在观察期间保持不变','链不可约且非周期时稳态唯一'],equation:'xₜ=Pᵗx₀，Pπ=π，1ᵀπ=1',explanation:'反复乘 P 等价于不断应用同一个线性变换。除特征值 1 外，其他特征值的模若小于 1，其分量会随 t 增大而衰减，所以状态最终沿特征值 1 的方向稳定。'},
    example:{title:'两类用户的留存与回流',intro:'调节“活跃用户留存率”和“沉默用户回流率”，逐步观察用户比例如何收敛到稳态。',facts:['状态：活跃 / 沉默','输入：2 × 2 转移矩阵','输出：每期分布与稳态分布'],takeaway:'稳态由转移机制决定，与初始分布无关；第二大特征值的模决定收敛速度。'},
    solution:['根据历史频数估计每种状态之间的转移概率。','构造列随机矩阵 P，并验证每列和为 1。','迭代 xₜ₊₁=Pxₜ 进行短期预测。','联立 (P−I)π=0 与 1ᵀπ=1 求稳态。'],
    conclusion:'马尔可夫链把概率演化转化为矩阵幂和特征向量问题，让短期预测与长期趋势使用同一套线性代数工具。'
  },
  svd: {
    page:'case-svd',no:'06',tag:'图像处理 · SVD',title:'用奇异值分解压缩图像',summary:'把图像矩阵拆成按重要性排序的秩一成分，用较少数据保留主要结构。',accent:'case-rose',formula:'A = UΣVᵀ',
    background:['灰度图像可以看作像素矩阵，高清图像往往包含大量相邻且高度相关的像素。','直接保存每个像素没有利用这种相关性，而低秩近似可以用更少参数概括主要明暗结构。'],
    problem:['如何把矩阵分解为按信息量排序的成分？','保留多少个成分才能平衡质量与存储量？','为什么截断 SVD 是最优低秩近似？'],
    modeling:[{title:'奇异值分解',formula:'A=UΣVᵀ',text:'左右奇异向量给出行、列方向，奇异值衡量对应秩一成分的重要性。'},{title:'秩 k 重构',formula:'Aₖ=Σᵏᵢ₌₁σᵢuᵢvᵢᵀ',text:'只保留最大的 k 个奇异值及其向量，得到压缩后的低秩矩阵。'},{title:'最优近似',formula:'‖A−Aₖ‖F²=Σᵢ₌ₖ₊₁σᵢ²',text:'Eckart–Young 定理保证截断 SVD 在所有秩 k 矩阵中具有最小 Frobenius 误差。'}],
    model:{variables:['A ∈ ℝᵐˣⁿ：原始图像矩阵','U、V：正交奇异向量矩阵','Σ：按降序排列的奇异值','k：保留的成分数'],assumptions:['像素矩阵存在可利用的低秩结构','用平方误差衡量重构质量','较小奇异值主要描述细节或噪声'],equation:'Aₖ=U[:,1:k]Σ[1:k]V[:,1:k]ᵀ',explanation:'每个 σᵢuᵢvᵢᵀ 都是一个秩一图案。奇异值从大到小排列，前几个成分先恢复整体轮廓，后续成分补充局部细节；存储量由 mn 降为 k(m+n+1)。'},
    example:{title:'导入图片并体验 SVD 压缩',intro:'默认使用 64 × 64 Lena 灰度测试图。也可以选择本地图片，系统会在浏览器中转为灰度矩阵；调节 k，即可对比原图与截断 SVD 的重构结果。',facts:['默认：64 × 64 Lena 灰度图','控制：保留秩 k','输出：灰度重构、参数量与误差'],takeaway:'较大的奇异值优先恢复主体结构；提高 k 会降低误差，但也增加需要保存的参数。'},
    solution:['把图像每个通道表示为数值矩阵 A。','计算 AᵀA 的特征值与特征向量，得到奇异值和右奇异向量。','选择最大的 k 个奇异值，并计算对应左右奇异向量。','重构 Aₖ，依据误差和压缩率选择 k。'],
    conclusion:'SVD 用最重要的秩一结构重新表达矩阵，是图像压缩、去噪和潜在语义分析的核心工具。'
  },
  'secret-sharing': {
    page:'case-secret-sharing',no:'07',tag:'信息安全 · 门限秘密共享',title:'用多项式把秘密安全地分给多人',summary:'把秘密藏进多项式常数项，分发若干取值点，并用任意达到门限的份额恢复秘密。',accent:'case-indigo',formula:'V · c = y，s = c₀',
    background:['重要密钥如果只交给一个人保管，会形成单点风险；直接复制给多人，又会让任何一人都能独自泄露秘密。','门限秘密共享把一个秘密拆成多份：单独的份额看不出秘密，只有达到规定人数时才能共同恢复。'],
    problem:['如何让任意 3 人可以恢复秘密，而少于 3 人无法确定秘密？','怎样用一个二次多项式生成彼此不同的 5 份份额？','为什么选出 3 个份额后，会自然得到一个范德蒙线性方程组？'],
    modeling:[{title:'隐藏秘密',formula:'f(x)=s+a₁x+a₂x²',text:'把秘密 s 放在多项式常数项，随机系数 a₁、a₂ 负责隐藏它；二次多项式需要 3 个点才能唯一确定。'},{title:'生成份额',formula:'shareᵢ=(xᵢ,f(xᵢ))',text:'给每位参与者一个不同的非零 xᵢ，并在有限域 GF(97) 中计算对应 yᵢ。单个点不包含完整多项式。'},{title:'恢复秘密',formula:'Vc=y',text:'选取任意 3 个份额，把未知系数 c=[s,a₁,a₂]ᵀ 写成线性方程组；求解后第一个分量就是秘密。'}],
    model:{variables:['s：需要保护的秘密，也是多项式常数项','a₁、a₂：随机隐藏系数','(xᵢ,yᵢ)：第 i 位参与者持有的份额','V：由不同 xᵢ 构成的 3 × 3 范德蒙矩阵'],assumptions:['所有运算在素数域 GF(97) 中完成','5 位参与者中任意 3 位可以恢复秘密','用于恢复的 xᵢ 互不相同，因此范德蒙矩阵可逆'],equation:'[1 x₁ x₁²; 1 x₂ x₂²; 1 x₃ x₃²][s a₁ a₂]ᵀ=[y₁ y₂ y₃]ᵀ (mod 97)',explanation:'每个份额都给出一条方程 yᵢ=s+a₁xᵢ+a₂xᵢ²。把三条方程叠放，系数矩阵的第 j 列依次是 x 的 0、1、2 次幂，这正是范德蒙矩阵。因为 x₁、x₂、x₃ 互不相同，行列式 ∏ᵢ<ⱼ(xⱼ−xᵢ) 非零，所以方程组有唯一解。'},
    example:{title:'完成一次 3-of-5 秘密分发与恢复',intro:'设置秘密和两个随机系数，系统会生成 5 份份额。选择任意 3 份建立方程组，观察范德蒙矩阵如何恢复多项式系数与秘密。',facts:['方案：3-of-5 门限共享','有限域：GF(97)','恢复：求解 3 × 3 线性方程组'],takeaway:'门限 t 对应多项式次数 t−1；达到 t 个不同取值点时，范德蒙矩阵可逆，秘密才被唯一确定。'},
    solution:['选择素数域 GF(p)，把秘密编码为域中的元素 s。','随机选择 t−1 个系数，构造次数为 t−1 的多项式 f(x)。','为每位参与者选择不同的非零 xᵢ，分发份额 (xᵢ,f(xᵢ))。','恢复时选取任意 t 份，建立范德蒙方程组 Vc=y。','在有限域中消元求解 c，读取常数项 c₀=s，并核验其余份额。'],
    conclusion:'秘密共享把“共同授权”转化为多项式插值问题；范德蒙矩阵的可逆性，正是达到门限后能够唯一恢复秘密的线性代数原因。'
  }
}

const caseGuides: Record<CaseId, CaseGuide> = {
  graphics: {
    knowledge: '矩阵乘法 · 齐次坐标 · 透视投影', action: '旋转立方体并改变镜头距离',
    question: '怎样用同一个矩阵，让立方体的所有顶点保持结构一致地运动？', input: '旋转角度、缩放比例、相机距离', output: '二维屏幕上的立方体投影',
    steps: ['先拖动旋转角度，观察所有顶点如何同步移动。', '改变缩放和相机距离，对比分清“物体变大”和“镜头靠近”。', '查看旋转矩阵，找出角度变化时同步改变的元素。'],
    observe: '矩阵作用于每个顶点，但顶点之间的连接关系始终保持不变。', challenge: '尝试让立方体接近正面，再只改变相机距离；判断透视与缩放的视觉差别。'
  },
  pca: {
    knowledge: '中心化 · 协方差 · 特征值与特征向量', action: '改变数据方向与噪声强度',
    question: '怎样用一条直线概括一群数据，同时尽可能保留它们的差异？', input: '数据云方向、垂直噪声', output: '第一主成分与方差保留率',
    steps: ['先降低噪声，观察数据是否更贴近主轴。', '旋转数据云，确认主轴会跟随数据方向改变。', '打开投影线，对比原始点和一维重构点之间的距离。'],
    observe: '第一主轴始终指向数据变化最大的方向；噪声越小，降到一维损失越少。', challenge: '把方差保留率调到 95% 以上，并观察此时重构误差处于什么水平。'
  },
  search: {
    knowledge: '向量表示 · 内积 · 余弦相似度', action: '编辑查询向量并观察排序',
    question: '怎样把“意思接近”转换为一个可以计算和排序的数字？', input: '查询的户外倾向与技术倾向', output: '候选内容的相似度排名',
    steps: ['先选择一个查询预设，观察查询箭头与第一名的方向。', '拖动两个语义分量，让查询向量在平面中转动。', '对比夹角和得分，验证方向越接近、余弦相似度越高。'],
    observe: '排序主要取决于向量方向，而不是箭头长度。', challenge: '不使用预设，把“前端编程课程”调到第一名，并记录查询向量的大致方向。'
  },
  'least-squares': {
    knowledge: '超定方程组 · 正交投影 · 正规方程', action: '手动拟合直线并挑战最小误差',
    question: '数据不能被一条直线完全穿过时，什么才算“最合适”的直线？', input: '直线斜率 m 与截距 b', output: '残差线与残差平方和 SSE',
    steps: ['先拖动斜率和截距，尝试让虚线残差整体变短。', '观察 SSE：某些残差变短时，另一些可能变长。', '点击计算最小二乘解，把自己的结果与全局最优结果比较。'],
    observe: '最优解平衡了所有样本的平方误差，并不要求穿过每一个点。', challenge: '先把 SSE 调到 1.5 以下，再点击最优解检查你与答案的差距。'
  },
  markov: {
    knowledge: '状态向量 · 矩阵迭代 · 特征值 1', action: '推进时间并改变转移概率',
    question: '只知道每一期的转移概率，能否预测系统最终会稳定在哪里？', input: '留存率、回流率与初始分布', output: '各期状态比例与理论稳态',
    steps: ['先推进 1 期，观察状态向量怎样被矩阵更新。', '连续推进 10 期，对比当前分布与理论稳态。', '改变留存率或回流率，观察稳态位置和收敛速度如何变化。'],
    observe: '在满足条件时，不同初始状态会逐渐靠近同一个特征向量方向。', challenge: '调节参数，使长期活跃比例超过 80%，再用迭代验证理论稳态。'
  },
  svd: {
    knowledge: '矩阵分解 · 奇异值 · 最优低秩近似', action: '导入图片并控制保留秩',
    question: '怎样只保存图像中最重要的结构，同时减少矩阵参数？', input: '灰度图像矩阵与保留秩 k', output: '低秩重构图、参数占比与误差',
    steps: ['先把 k 调得很小，观察最先恢复的是轮廓还是细节。', '逐渐增大 k，同时比较参数占比和重构误差。', '导入自己的图片，判断复杂纹理是否需要更高的秩。'],
    observe: '较大的奇异值先恢复整体结构，较小的奇异值继续补充细节。', challenge: '尝试用不超过 30% 的参数，得到肉眼仍清晰可辨的重构图。'
  },
  'secret-sharing': {
    knowledge: '多项式 · 线性方程组 · 范德蒙矩阵 · 有限域', action: '生成 5 份份额并用任意 3 份恢复秘密',
    question: '怎样让任意 3 人可以共同恢复秘密，同时保证 1 人或 2 人无法确定秘密？', input: '秘密 s、随机系数 a₁ 与 a₂、参与恢复的份额', output: '范德蒙方程组、恢复系数与秘密',
    steps: ['先改变秘密与随机系数，观察 5 份份额怎样同步变化。', '只选择 2 份，确认信息不足；再补到 3 份，观察恢复结果出现。', '更换任意一组 3 份份额，对比范德蒙矩阵并验证恢复秘密不变。'],
    observe: '三份份额分别给出一条关于 s、a₁、a₂ 的线性方程；互异的 x 值使范德蒙矩阵可逆，因此系数被唯一确定。', challenge: '连续选择两组完全不同的 3 份份额，确认恢复出的 s、a₁、a₂ 完全相同。'
  }
}

const projectMeta: Record<CaseId, ProjectMeta> = {
  graphics: {
    role: '游戏图形工程师', client: '校园创客工作室', duration: '25–35 分钟', level: '入门',
    mission: '为一款校园探索游戏设计稳定的三维物体变换方案，让模型在旋转、缩放和镜头移动时保持正确结构。',
    deliverable: '一份“模型到屏幕”的变换方案，并说明矩阵乘法顺序为什么不能交换。',
    outcomes: ['把旋转、缩放与投影写成矩阵链', '区分模型缩放和相机远近', '用顶点变化解释整体图形变化'],
    hypotheses: ['只要改变顶点坐标，不需要矩阵。', '同一个矩阵可以一致地变换所有顶点。', '旋转、缩放和投影的顺序可以任意交换。'],
    evidencePrompts: ['哪一个参数改变了物体本身？', '哪一个参数改变了观察方式？', '矩阵如何保证顶点连接关系不变？']
  },
  pca: {
    role: '数据分析师', client: '校园环境监测小组', duration: '30–40 分钟', level: '进阶',
    mission: '把多个高度相关的传感器指标压缩成一个主要指标，在尽量保留变化趋势的同时减少数据维度。',
    deliverable: '一份降维建议：选择主方向、报告方差保留率，并解释信息损失来自哪里。',
    outcomes: ['理解中心化与协方差矩阵', '把最大特征值对应方向解释为主轴', '用重构误差评价降维效果'],
    hypotheses: ['任意方向都能保留同样多的信息。', '数据变化最大的方向最适合作为主成分。', '噪声越大，一维降维效果越好。'],
    evidencePrompts: ['主轴怎样跟随数据云旋转？', '噪声增大时方差保留率怎样变化？', '投影距离代表什么损失？']
  },
  search: {
    role: '智能搜索工程师', client: '校园资源检索平台', duration: '25–35 分钟', level: '入门',
    mission: '设计一个能理解“意思相近”的资源排序器，让表达不同但语义接近的内容仍能被检索出来。',
    deliverable: '一套查询向量与排序解释，说明第一名为何比其他候选更接近用户意图。',
    outcomes: ['把对象表示成同一空间中的向量', '用内积和夹角解释余弦相似度', '根据相似度完成候选排序'],
    hypotheses: ['向量越长，语义一定越相似。', '向量方向越接近，余弦相似度越高。', '只比较关键词就能理解所有语义。'],
    evidencePrompts: ['查询箭头靠近谁时排名会上升？', '长度和方向分别影响什么？', '为什么单位化后可以直接比较内积？']
  },
  'least-squares': {
    role: '实验测量工程师', client: '物理实验室', duration: '30–40 分钟', level: '进阶',
    mission: '根据一组带噪测量数据标定传感器，找出一条总体误差最小、可以用于后续预测的直线。',
    deliverable: '一组拟合参数与误差报告，并从投影角度解释为什么它是最小二乘解。',
    outcomes: ['把数据组织成超定线性方程组', '用残差平方和评价方案', '把正规方程理解为正交投影条件'],
    hypotheses: ['最优直线必须穿过所有观测点。', '让残差平方和最小可以平衡所有观测。', '只要某一个点误差最小，整体拟合就最好。'],
    evidencePrompts: ['斜率变化时哪些残差同步变长？', 'SSE 为什么要平方后求和？', '最优残差与列空间有什么关系？']
  },
  markov: {
    role: '产品增长分析师', client: '校园学习应用团队', duration: '25–35 分钟', level: '进阶',
    mission: '预测活跃用户与沉默用户的长期比例，并判断提高留存还是促进回流更能改善长期活跃水平。',
    deliverable: '一份用户状态预测与策略建议，包含短期迭代结果和理论稳态。',
    outcomes: ['把状态流动写成转移矩阵', '用矩阵迭代预测多期分布', '把稳态解释为特征值 1 的特征向量'],
    hypotheses: ['长期分布只由初始状态决定。', '稳定分布满足矩阵作用后保持不变。', '所有转移矩阵都会立即到达稳态。'],
    evidencePrompts: ['推进 10 期后当前分布靠近什么？', '哪项概率更明显地提高稳态活跃率？', '为什么稳态对应特征值 1？']
  },
  svd: {
    role: '图像算法工程师', client: '校园影像档案馆', duration: '35–45 分钟', level: '挑战',
    mission: '在图像仍可辨认的前提下尽量减少保存参数，为灰度影像制定一套可解释的压缩方案。',
    deliverable: '一份低秩压缩方案：给出保留秩、参数占比、重构误差和视觉质量判断。',
    outcomes: ['把图像理解为灰度矩阵', '理解奇异值代表的结构重要性', '在压缩率与重构质量之间做权衡'],
    hypotheses: ['每个奇异值承载同样重要的信息。', '较大的奇异值优先恢复主要结构。', '保留秩越小，图像一定越清晰。'],
    evidencePrompts: ['最先恢复的是轮廓还是纹理？', '参数占比与误差怎样此消彼长？', '什么样的图像需要更高的秩？']
  },
  'secret-sharing': {
    role: '密码系统设计师', client: '校园数据安全委员会', duration: '35–45 分钟', level: '挑战',
    mission: '为一份重要恢复密钥设计 3-of-5 门限共享方案：任何 3 位保管人可以联合恢复，少于 3 位不能确定秘密。',
    deliverable: '一份门限共享设计，包含份额生成规则、范德蒙方程组和秘密恢复验证。',
    outcomes: ['用二次多项式生成五份秘密份额', '把三份份额写成线性方程组', '识别并解释范德蒙矩阵为何可逆'],
    hypotheses: ['两份份额已经足以唯一恢复二次多项式。', '三个不同横坐标形成的范德蒙矩阵可逆。', '份额的横坐标可以重复而不影响恢复。'],
    evidencePrompts: ['只有两份时未知数和方程数分别是多少？', '矩阵每一列为什么是 x 的连续幂？', '更换三位参与者后恢复出的常数项是否相同？']
  }
}

const projectStages = [
  { id: 'project-brief', label: '接收任务' },
  { id: 'project-plan', label: '形成猜想' },
  { id: 'project-lab', label: '运行实验' },
  { id: 'project-model', label: '解释模型' },
  { id: 'project-report', label: '提交方案' }
]

export function Applications({ navigate }: { navigate: (page: Page) => void }) {
  const scrollToProjects = () => document.getElementById('project-library')?.scrollIntoView({ behavior: 'smooth' })
  return <main className="module-page applications-page project-hub">
    <div className="page-shell">
      <button className="back-link" onClick={() => navigate('home')}>← 返回首页</button>
      <header className="project-hub-hero">
        <div className="project-hub-copy">
          <span>PROJECT-BASED LEARNING</span>
          <h1>不是“看懂案例”，<br/>而是完成一个项目。</h1>
          <p>你将以工程师或分析师的身份接收真实任务，提出猜想、操作模型、收集证据，最后交付一份有数学依据的解决方案。</p>
          <button className="project-primary-action" onClick={scrollToProjects}>选择第一个项目 <b>↓</b></button>
        </div>
        <aside className="project-method-board" aria-label="项目学习路径">
          <span>一次完整的项目经历</span>
          {projectStages.map((stage, index) => <div key={stage.id}><b>{String(index + 1).padStart(2, '0')}</b><strong>{stage.label}</strong><i>{index === projectStages.length - 1 ? '完成交付' : '继续推进 →'}</i></div>)}
        </aside>
      </header>

      <section className="project-principles" aria-label="项目学习特点">
        <article><b>01</b><div><strong>先有任务，再学工具</strong><p>每个知识点都服务于一个需要解决的现实问题。</p></div></article>
        <article><b>02</b><div><strong>先做预测，再看结果</strong><p>用实验检验自己的判断，而不是被动接受结论。</p></div></article>
        <article><b>03</b><div><strong>用证据解释方案</strong><p>最终交付包含参数、图形、误差和线性代数依据。</p></div></article>
      </section>

      <section className="project-library" id="project-library">
        <header className="project-library-heading"><div><span>七个真实任务</span><h2>选择你的项目角色</h2></div><p>从直观入门到综合挑战，逐步建立“建模—计算—解释”的能力。</p></header>
        <div className="project-grid">
          {(Object.entries(cases) as [CaseId, typeof cases[CaseId]][]).map(([id, item]) => {
            const meta = projectMeta[id]
            const guide = caseGuides[id]
            return <article className={`project-card ${item.accent}`} key={item.no}>
              <div className="project-card-cover"><span>PROJECT {item.no}</span><CaseGlyph id={id}/><div><small>{meta.client}</small><strong>{item.formula}</strong></div></div>
              <div className="project-card-body">
                <div className="project-role"><span>你的角色</span><strong>{meta.role}</strong></div>
                <h3>{item.title}</h3><p>{meta.mission}</p>
                <div className="project-card-meta"><span>{meta.duration}</span><span>{meta.level}</span></div>
                <div className="project-card-tool"><small>核心工具</small><strong>{guide.knowledge}</strong></div>
                <button onClick={() => navigate(item.page)}>领取这个项目 <b>→</b></button>
              </div>
            </article>
          })}
        </div>
      </section>
    </div>
  </main>
}

export function ApplicationDetail({ id, navigate }: { id: CaseId; navigate: (page: Page) => void }) {
  const item = cases[id]
  const guide = caseGuides[id]
  const meta = projectMeta[id]
  const [completed, setCompleted] = useState([false, false, false, false, false])
  const [hypothesis, setHypothesis] = useState('')
  const [evidence, setEvidence] = useState('')
  const [reportChecks, setReportChecks] = useState([false, false, false])
  const [reflection, setReflection] = useState('')
  const submitted = completed[4]
  const invalidate = (stage: number) => {
    setCompleted(current => current.map((done, i) => done && i !== stage && i !== 4))
  }
  const progress = completed.filter(Boolean).length * 20
  const goTo = (target: string) => document.getElementById(target)?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  const completeStage = (index: number, next?: string) => {
    setCompleted(current => current.map((value, itemIndex) => itemIndex === index ? true : value))
    if (next) window.setTimeout(() => goTo(next), 120)
  }
  const missingStages = projectStages.filter((_, i) => i < 4 && !completed[i])
  const reportReady = !missingStages.length && reportChecks.every(Boolean) && reflection.trim().length >= 12
  const report = [item.title, meta.mission, '初始判断：' + hypothesis, '实验记录：' + evidence, '结论：' + reflection].join('\n\n')
  const submitProject = () => {
    if (!reportReady) return
    completeStage(4)
  }

  return <main className={`case-page project-detail-page ${item.accent}`}><div className="page-shell">
    <button className="back-link" onClick={() => navigate('applications')}>← 返回项目中心</button>
    <header className="project-detail-hero">
      <div className="project-detail-copy"><span>PROJECT {item.no} · {item.tag}</span><p className="project-role-label">本次角色：{meta.role}</p><h1>{item.title}</h1><p>{meta.mission}</p><button className="project-primary-action" onClick={() => goTo('project-brief')}>接受任务并开始 <b>↓</b></button></div>
      <aside className="project-brief-board"><CaseGlyph id={id}/><span>{meta.client} 发来的任务</span><strong>{meta.deliverable}</strong><div><p><small>预计用时</small>{meta.duration}</p><p><small>难度</small>{meta.level}</p></div></aside>
    </header>

    <div className="project-progress-dock">
      <div className="project-progress-summary"><span>项目进度</span><strong>{progress}%</strong><i><b style={{ width: `${progress}%` }}/></i></div>
      <nav aria-label="项目阶段">{projectStages.map((stage, index) => <button key={stage.id} className={completed[index] ? 'completed' : ''} onClick={() => goTo(stage.id)}><b>{completed[index] ? '✓' : index + 1}</b><span>{stage.label}</span></button>)}</nav>
    </div>

    <section className="project-stage" id="project-brief">
      <ProjectStageHeading number="01" title="接收任务：把现实问题说清楚" description="先理解客户真正需要什么，再把任务拆成可以计算的问题。" />
      <div className="project-scene-grid"><article className="project-story"><span>真实情境</span>{item.background.map(text => <p key={text}>{text}</p>)}</article><aside className="project-mission-card"><span>你的交付目标</span><strong>{meta.deliverable}</strong><div><small>驱动问题</small><p>{guide.question}</p></div></aside></div>
      <div className="project-question-list">{item.problem.map((text, index) => <article key={text}><b>Q{index + 1}</b><p>{text}</p></article>)}</div>
      <ProjectStageFooter completed={completed[0]} label="我已理解项目任务" onComplete={() => completeStage(0, 'project-plan')} />
    </section>

    <section className="project-stage project-plan-stage" id="project-plan">
      <ProjectStageHeading number="02" title="形成猜想：先预测，再验证" description="选择你当前最认同的判断。稍后的实验会告诉你，它是否站得住脚。" />
      <div className="project-toolkit"><span>本项目工具箱</span><strong>{guide.knowledge}</strong><p>输入：{guide.input}</p><p>输出：{guide.output}</p></div>
      <div className="project-outcomes">{meta.outcomes.map((outcome, index) => <article key={outcome}><b>{index + 1}</b><span>完成后你能</span><strong>{outcome}</strong></article>)}</div>
      <div className="project-hypothesis"><span>我的初始判断</span><div>{meta.hypotheses.map((option, index) => <button key={option} className={hypothesis === option ? 'selected' : ''} aria-pressed={hypothesis === option} onClick={() => { if (hypothesis !== option) invalidate(1); setHypothesis(option) }}><b>{String.fromCharCode(65 + index)}</b><span>{option}</span></button>)}</div>{hypothesis && <p>已记录。完成实验后，请回到这里检查你的判断。</p>}</div>
      <ProjectStageFooter completed={completed[1]} disabled={!hypothesis} label={hypothesis ? '保存猜想，进入实验' : '请先选择一个判断'} onComplete={() => completeStage(1, 'project-lab')} />
    </section>

    <section className="project-stage project-lab-stage" id="project-lab">
      <ProjectStageHeading number="03" title={`运行实验：${item.example.title}`} description={item.example.intro} />
      <LabGuide guide={guide}/>
      <div className="example-facts">{item.example.facts.map(fact => <span key={fact}>{fact}</span>)}</div>
      <CaseInteractive id={id}/>
      <div className="project-evidence"><div><span>证据提示</span>{meta.evidencePrompts.map(prompt => <p key={prompt}>• {prompt}</p>)}<strong>{guide.observe}</strong></div><label><span>我的实验记录</span><textarea value={evidence} onChange={event => { invalidate(2); setEvidence(event.target.value) }} placeholder="写下你改变了什么、观察到什么，以及哪一个数值或图形支持你的判断……"/><small>{evidence.trim().length < 8 ? '请用至少 8 个字写下观察。' : '观察已记录，可以进入模型解释。'}</small></label></div>
      <div className="project-challenge"><span>加分挑战</span><strong>{guide.challenge}</strong></div>
      <ProjectStageFooter completed={completed[2]} disabled={evidence.trim().length < 8} label={evidence.trim().length >= 8 ? '保存证据，解释模型' : '先写下实验观察'} onComplete={() => completeStage(2, 'project-model')} />
    </section>

    <section className="project-stage" id="project-model">
      <ProjectStageHeading number="04" title="解释模型：把现象翻译成线性代数" description="现在回到公式，说明实验中的输入、变化和结果分别对应什么数学对象。" />
      <div className="modeling-grid">{item.modeling.map((model, index) => <article key={model.title}><small>模型部件 {index + 1}</small><span>{model.formula}</span><h3>{model.title}</h3><p>{model.text}</p></article>)}</div>
      <ModelSpecification model={item.model}/>
      <p className="example-takeaway"><b>连接实验与模型</b>{item.example.takeaway}</p>
      <ProjectStageFooter completed={completed[3]} label="我能用模型解释实验" onComplete={() => completeStage(3, 'project-report')} />
    </section>

    <section className="project-stage project-report-stage" id="project-report">
      <ProjectStageHeading number="05" title="提交方案：用证据说服客户" description="一份好的项目结论不仅给出答案，还说明使用了什么模型、证据是否充分、方案有什么限制。" />
      <div className="project-report-grid"><div className="project-solution-path"><span>可复用的求解流程</span>{item.solution.map((text, index) => <article key={text}><b>{String(index + 1).padStart(2, '0')}</b><p>{text}</p></article>)}</div><div className="project-submit-panel"><span>交付前检查</span>{['我明确回答了项目驱动问题', '我引用了实验中的数值或图形证据', '我说明了所用矩阵模型及其限制'].map((label, index) => <label key={label}><input type="checkbox" checked={reportChecks[index]} onChange={event => { invalidate(4); setReportChecks(current => current.map((value, itemIndex) => itemIndex === index ? event.target.checked : value)) }}/><span>{label}</span></label>)}<label className="project-reflection"><span>给客户的结论</span><textarea value={reflection} onChange={event => { invalidate(4); setReflection(event.target.value) }} placeholder="用自己的话写出最终建议，并说明线性代数如何帮助你得到这个结论。"/></label><p role="status">{missingStages.length ? `请先完成：${missingStages.map(stage => stage.label).join("、")}` : !reportChecks.every(Boolean) ? "请逐项完成交付检查。" : reflection.trim().length < 12 ? "结论至少需要 12 个字。" : "报告仅保留在当前页面，请下载保存。"}</p><button disabled={!reportReady || submitted} onClick={submitProject}>{submitted ? '项目已完成 ✓' : '完成项目报告'}</button></div></div>
      {submitted && <div className="project-complete-banner"><span>PROJECT {item.no} COMPLETED</span><h2>项目完成：你已经用线性代数解决了一个真实问题。</h2><p>{item.conclusion}</p><a download={`${item.title}.txt`} href={`data:text/plain;charset=utf-8,${encodeURIComponent(report)}`}>下载项目报告</a><button onClick={() => navigate('applications')}>返回项目中心，领取下一个任务 <b>→</b></button></div>}
    </section>
  </div></main>
}

function ProjectStageHeading({ number, title, description }: { number: string; title: string; description: string }) {
  return <header className="project-stage-heading"><span>{number}</span><div><small>PROJECT MILESTONE</small><h2>{title}</h2><p>{description}</p></div></header>
}

function ProjectStageFooter({ completed, disabled = false, label, onComplete }: { completed: boolean; disabled?: boolean; label: string; onComplete: () => void }) {
  return <div className={`project-stage-footer ${completed ? 'completed' : ''}`}><span>{completed ? '本阶段已完成' : '准备好后继续推进'}</span><button disabled={disabled || completed} onClick={onComplete}>{completed ? '已完成 ✓' : label}<b>→</b></button></div>
}

function CaseGlyph({ id }: { id: CaseId }) {
  return <div className={`case-glyph glyph-${id}`} aria-hidden="true"><i/><i/><i/><b/></div>
}

function LabGuide({ guide }: { guide: CaseGuide }) {
  const [active, setActive] = useState(0)
  const [done, setDone] = useState([false, false, false])
  const selectTask = (index: number) => setActive(index)
  const finishTask = () => {
    setDone(current => current.map((value, index) => index === active ? true : value))
    if (active < guide.steps.length - 1) setActive(active + 1)
  }
  return <div className="lab-guide project-lab-guide">
    <div className="lab-guide-tabs" role="tablist" aria-label="实验任务清单">{guide.steps.map((step, index) => <button key={step} className={`${active === index ? 'active' : ''} ${done[index] ? 'done' : ''}`} onClick={() => selectTask(index)} role="tab" aria-selected={active === index}><b>{done[index] ? '✓' : index + 1}</b><span>{['改变输入', '观察变化', '解释结果'][index]}</span></button>)}</div>
    <div className="lab-guide-instruction" role="tabpanel" aria-live="polite"><span>当前实验任务 · {done.filter(Boolean).length}/3</span><strong>{guide.steps[active]}</strong><button onClick={finishTask}>{done[active] ? '重新检查这一项' : '完成这一项'} <b>→</b></button></div>
  </div>
}

function ModelSpecification({ model }: { model: { variables: string[]; assumptions: string[]; equation: string; explanation: string } }) {
  return <div className="model-specification"><div className="model-equation"><span>核心矩阵模型</span><strong>{model.equation}</strong><p>{model.explanation}</p></div><div className="model-definitions"><section><h3>变量与维度</h3>{model.variables.map(item=><p key={item}>{item}</p>)}</section><section><h3>建模假设</h3>{model.assumptions.map(item=><p key={item}>{item}</p>)}</section></div></div>
}

function CaseInteractive({ id }: { id: CaseId }) {
  if (id === 'graphics') return <GraphicsDemo/>
  if (id === 'pca') return <PcaDemo/>
  if (id === 'search') return <SearchDemo/>
  if (id === 'least-squares') return <LeastSquaresDemo/>
  if (id === 'markov') return <MarkovDemo/>
  if (id === 'svd') return <SvdDemo/>
  return <SecretSharingDemo/>
}

function DemoRange({ label, value, min, max, step, suffix = '', onChange }: { label: string; value: number; min: number; max: number; step: number; suffix?: string; onChange: (value: number) => void }) {
  return <label className="demo-range"><span>{label}<strong>{formatNumber(value)}{suffix}</strong></span><input type="range" min={min} max={max} step={step} value={value} onChange={event => onChange(Number(event.target.value))}/></label>
}

function GraphicsDemo() {
  const [angle, setAngle] = useState(32)
  const [distance, setDistance] = useState(5)
  const [scale, setScale] = useState(1)
  const radians = angle * Math.PI / 180
  const cosine = Math.cos(radians), sine = Math.sin(radians)
  const vertices = useMemo(() => [-1,1].flatMap(x => [-1,1].flatMap(y => [-1,1].map(z => [x,y,z]))), [])
  const edges = useMemo(() => vertices.flatMap((vertex,index) => vertices.map((other,otherIndex) => ({index,otherIndex,difference:vertex.reduce((sum,value,coordinate)=>sum+(value===other[coordinate]?0:1),0)})).filter(edge=>edge.otherIndex>edge.index&&edge.difference===1)), [vertices])
  const transformed = vertices.map(([x,y,z]) => { const xr=(x*cosine+z*sine)*scale,zr=(-x*sine+z*cosine)*scale; const factor=distance/(distance+zr); return [320+xr*88*factor,180-y*scale*88*factor] })
  return <div className="case-demo demo-layout"><div className="demo-controls"><span className="demo-label">控制模型矩阵与相机</span><div className="demo-quick-actions"><button onClick={()=>{setAngle(0);setScale(1);setDistance(5)}}>正面观察</button><button onClick={()=>{setAngle(45);setScale(1);setDistance(5)}}>旋转 45°</button><button onClick={()=>{setAngle(45);setScale(1);setDistance(8)}}>拉远镜头</button></div><DemoRange label="绕 y 轴旋转" value={angle} min={-180} max={180} step={1} suffix="°" onChange={setAngle}/><DemoRange label="模型缩放" value={scale} min={.5} max={1.6} step={.1} onChange={setScale}/><DemoRange label="相机距离" value={distance} min={3} max={9} step={.1} onChange={setDistance}/><div className="demo-matrix"><span>Rᵧ({angle}°)</span><div>{[[cosine,0,sine],[0,1,0],[-sine,0,cosine]].flat().map((value,index)=><i key={index}>{formatNumber(value)}</i>)}</div></div></div><div className="demo-stage"><header><b>透视投影结果</b><span>8 个顶点 · 12 条边</span></header><svg viewBox="0 0 640 360" role="img" aria-label="可调节旋转、缩放和相机距离的立方体透视投影"><defs><linearGradient id="cube-bg" x1="0" x2="1" y1="0" y2="1"><stop stopColor="#edf6ff"/><stop offset="1" stopColor="#f8fbff"/></linearGradient></defs><rect width="640" height="360" rx="20" fill="url(#cube-bg)"/><line x1="70" y1="300" x2="570" y2="300" stroke="#cddbea" strokeDasharray="6 7"/>{edges.map(edge=><line key={`${edge.index}-${edge.otherIndex}`} x1={transformed[edge.index][0]} y1={transformed[edge.index][1]} x2={transformed[edge.otherIndex][0]} y2={transformed[edge.otherIndex][1]} stroke="#257ed7" strokeWidth="3"/>)}{transformed.map((point,index)=><circle key={index} cx={point[0]} cy={point[1]} r="5" fill="#fff" stroke="#1474cc" strokeWidth="3"/>)}<text x="24" y="34" fill="#6f8092">p_screen = P · Rᵧ · S · p_model</text></svg></div></div>
}

function PcaDemo() {
  const [angle, setAngle] = useState(28)
  const [noise, setNoise] = useState(.55)
  const [showProjection, setShowProjection] = useState(true)
  const source = useMemo(() => [-2.8,-2.3,-1.9,-1.35,-.9,-.35,.15,.65,1.1,1.55,2.1,2.7].map((x,index)=>[x,.28*x+[.45,-.35,.2,-.55,.32,-.18,.5,-.4,.15,-.28,.38,-.22][index]*noise]), [noise])
  const radians=angle*Math.PI/180,cosine=Math.cos(radians),sine=Math.sin(radians)
  const points=source.map(([x,y])=>[x*cosine-y*sine,x*sine+y*cosine])
  const mean=[points.reduce((sum,p)=>sum+p[0],0)/points.length,points.reduce((sum,p)=>sum+p[1],0)/points.length]
  const centered=points.map(([x,y])=>[x-mean[0],y-mean[1]])
  const a=centered.reduce((sum,p)=>sum+p[0]*p[0],0)/(points.length-1),b=centered.reduce((sum,p)=>sum+p[0]*p[1],0)/(points.length-1),d=centered.reduce((sum,p)=>sum+p[1]*p[1],0)/(points.length-1)
  const root=Math.sqrt((a-d)**2+4*b*b),lambda1=(a+d+root)/2,lambda2=(a+d-root)/2
  let principal=[b,lambda1-a];if(Math.hypot(...principal)<1e-8)principal=[1,0];const norm=Math.hypot(...principal);principal=principal.map(value=>value/norm)
  const contribution=lambda1/(lambda1+lambda2)*100
  const reconstructionError=Math.sqrt(Math.max(0,lambda2)*(points.length-1)/points.length)
  const scale = Math.min(74, 150 / Math.max(...centered.map(p => Math.hypot(...p))))
  const screen=([x,y]:number[])=>[320+x*scale,180-y*scale]
  const axisStart=screen(principal.map(value=>-value*4)),axisEnd=screen(principal.map(value=>value*4))
  return <div className="case-demo demo-layout"><div className="demo-controls"><span className="demo-label">改变数据并观察降维</span><div className="demo-quick-actions"><button onClick={()=>{setAngle(28);setNoise(.2)}}>低噪声</button><button onClick={()=>{setAngle(28);setNoise(1.25)}}>高噪声</button><button onClick={()=>setShowProjection(value=>!value)}>{showProjection?'隐藏投影':'显示投影'}</button></div><DemoRange label="数据云方向" value={angle} min={-80} max={80} step={1} suffix="°" onChange={setAngle}/><DemoRange label="垂直噪声" value={noise} min={.1} max={1.5} step={.05} onChange={setNoise}/><label className="demo-check"><input type="checkbox" checked={showProjection} onChange={event=>setShowProjection(event.target.checked)}/><span>显示样本到一维主轴的投影</span></label><div className="pca-metrics"><div><span>λ₁</span><strong>{formatNumber(lambda1)}</strong></div><div><span>λ₂</span><strong>{formatNumber(lambda2)}</strong></div><div><span>方差保留率</span><strong>{formatNumber(contribution)}%</strong></div><div><span>一维重构 RMSE</span><strong>{formatNumber(reconstructionError)}</strong></div></div></div><div className="demo-stage"><header><b>数据云、主轴与重构点</b><span>虚线主轴 q₁ 最大化投影方差</span></header><svg viewBox="0 0 640 360" role="img" aria-label="可调节方向、噪声并显示一维重构误差的主成分分析示例"><rect width="640" height="360" rx="20" fill="#faf8ff"/><line x1="40" y1="180" x2="600" y2="180" stroke="#d9d3ed"/><line x1="320" y1="25" x2="320" y2="335" stroke="#d9d3ed"/><line x1={axisStart[0]} y1={axisStart[1]} x2={axisEnd[0]} y2={axisEnd[1]} stroke="#755be2" strokeWidth="3" strokeDasharray="8 7"/>{centered.map((point,index)=>{const projection=point[0]*principal[0]+point[1]*principal[1];const projected=screen([principal[0]*projection,principal[1]*projection]);const plotted=screen(point);return <g key={index}>{showProjection&&<><line x1={plotted[0]} y1={plotted[1]} x2={projected[0]} y2={projected[1]} stroke="#a99dde" strokeDasharray="3 5" opacity=".55"/><circle cx={projected[0]} cy={projected[1]} r="4" fill="#755be2"/></>}<circle cx={plotted[0]} cy={plotted[1]} r="6" fill="#fff" stroke="#755be2" strokeWidth="3"/></g>})}<text x="24" y="34" fill="#746d8b">Z=Xcq₁，X̂=Zq₁ᵀ</text></svg></div></div>
}

const searchItems = [{name:'轻量双人帐篷',vector:[.95,.2]},{name:'便携羽绒睡袋',vector:[.78,.48]},{name:'家用咖啡机',vector:[-.72,-.28]},{name:'前端编程课程',vector:[-.62,.86]},{name:'智能手机评测',vector:[-.48,.72]}]
const queryPresets=[{name:'轻量露营',vector:[.92,.3]},{name:'咖啡器具',vector:[-.88,-.35]},{name:'学习编程',vector:[-.58,.9]}]
function SearchDemo() {
  const [semanticX,setSemanticX]=useState(.92),[semanticY,setSemanticY]=useState(.3)
  const [queryName,setQueryName]=useState('轻量露营')
  const query=[semanticX,semanticY]
  const results=Math.hypot(...query) === 0 ? [] : searchItems.map(item=>({...item,score:cosineSimilarity(query,item.vector)})).sort((left,right)=>right.score-left.score)
  const plot=([x,y]:number[])=>[170+x*120,150-y*120]
  const qEnd=plot(query)
  const choosePreset=(preset:typeof queryPresets[number])=>{setQueryName(preset.name);setSemanticX(preset.vector[0]);setSemanticY(preset.vector[1])}
  return <div className="case-demo demo-layout"><div className="demo-controls"><span className="demo-label">选择或编辑查询向量</span><div className="query-presets">{queryPresets.map(preset=><button className={queryName===preset.name?'active':''} key={preset.name} onClick={()=>choosePreset(preset)}>{preset.name}</button>)}</div><DemoRange label="户外倾向（x）" value={semanticX} min={-1} max={1} step={.01} onChange={value=>{setSemanticX(value);setQueryName('自定义')}}/><DemoRange label="技术倾向（y）" value={semanticY} min={-1} max={1} step={.01} onChange={value=>{setSemanticY(value);setQueryName('自定义')}}/><div className="query-vector"><span>{queryName}</span>q = ({formatNumber(semanticX)}, {formatNumber(semanticY)})</div><div className="ranking">{!results.length && <p role="status">零向量没有方向，无法计算余弦相似度。请调整任一分量。</p>}{results.map((item,index)=><div key={item.name}><b>{index+1}</b><span>{item.name}<i style={{width:`${(item.score+1)*50}%`}}/></span><strong>{formatNumber(item.score)}</strong></div>)}</div></div><div className="demo-stage search-stage"><header><b>二维语义空间</b><span>夹角越小，余弦相似度越高</span></header><svg viewBox="0 0 340 300" role="img" aria-label="可选择查询预设、编辑查询向量并观察余弦相似度排序"><rect width="340" height="300" rx="20" fill="#f4fcfb"/><line x1="25" y1="150" x2="315" y2="150" stroke="#bcdedb"/><line x1="170" y1="20" x2="170" y2="280" stroke="#bcdedb"/><text x="252" y="143" fill="#6f8888">户外 +</text><text x="8" y="143" fill="#6f8888">− 居家</text><text x="177" y="25" fill="#6f8888">技术 +</text>{searchItems.map((item,index)=>{const point=plot(item.vector);return <g key={item.name}><circle cx={point[0]} cy={point[1]} r="7" fill={index<2?'#27aeb6':'#829fa2'}/><text x={point[0]+8} y={point[1]-7} fill="#52696b">{item.name.slice(0,4)}</text></g>})}<line x1="170" y1="150" x2={qEnd[0]} y2={qEnd[1]} stroke="#147ce5" strokeWidth="4"/><circle cx={qEnd[0]} cy={qEnd[1]} r="7" fill="#fff" stroke="#147ce5" strokeWidth="3"/><text x={qEnd[0]+9} y={qEnd[1]+16} fill="#147ce5">q</text></svg></div></div>
}

const regressionPoints=[[0,1.1],[1,2.2],[2,2.7],[3,4.3],[4,4.8],[5,6.3],[6,6.6],[7,8.2]]
function LeastSquaresDemo(){
  const [slope,setSlope]=useState(.75),[intercept,setIntercept]=useState(1.4)
  const meanX=regressionPoints.reduce((sum,p)=>sum+p[0],0)/regressionPoints.length,meanY=regressionPoints.reduce((sum,p)=>sum+p[1],0)/regressionPoints.length
  const optimalSlope=regressionPoints.reduce((sum,p)=>sum+(p[0]-meanX)*(p[1]-meanY),0)/regressionPoints.reduce((sum,p)=>sum+(p[0]-meanX)**2,0),optimalIntercept=meanY-optimalSlope*meanX
  const sse=regressionPoints.reduce((sum,[x,y])=>sum+(y-(intercept+slope*x))**2,0)
  const screen=([x,y]:number[])=>[55+x*72,320-y*26]
  const lineStart=screen([0,intercept]),lineEnd=screen([7,intercept+slope*7])
  return <div className="case-demo demo-layout"><div className="demo-controls"><span className="demo-label">手动拟合并比较最优解</span><div className="demo-quick-actions"><button onClick={()=>{setSlope(.55);setIntercept(2.4)}}>较差猜测</button><button onClick={()=>{setSlope(.9);setIntercept(1)}}>接近答案</button><button onClick={()=>{setSlope(optimalSlope);setIntercept(optimalIntercept)}}>显示最优</button></div><DemoRange label="斜率 m" value={slope} min={.5} max={1.25} step={.05} onChange={setSlope}/><DemoRange label="截距 b" value={intercept} min={0} max={3} step={.05} onChange={setIntercept}/><button className="demo-action" onClick={()=>{setSlope(optimalSlope);setIntercept(optimalIntercept)}}>计算最小二乘解</button><div className="pca-metrics"><div><span>残差平方和 SSE</span><strong>{formatNumber(sse)}</strong></div><div><span>最优参数</span><strong>m={formatNumber(optimalSlope)}</strong></div></div><div className="normal-equation">XᵀXβ̂ = Xᵀy</div></div><div className="demo-stage"><header><b>观测点、拟合线与残差</b><span>虚线长度决定平方误差</span></header><svg viewBox="0 0 640 360" role="img" aria-label="可调节斜率和截距并计算最小二乘解的线性回归示例"><rect width="640" height="360" rx="20" fill="#fff9f2"/><line x1="45" y1="320" x2="605" y2="320" stroke="#e8d8c5"/><line x1="55" y1="28" x2="55" y2="330" stroke="#e8d8c5"/>{regressionPoints.map(([x,y],index)=>{const point=screen([x,y]),fit=screen([x,intercept+slope*x]);return <g key={index}><line x1={point[0]} y1={point[1]} x2={fit[0]} y2={fit[1]} stroke="#e7a15d" strokeDasharray="4 5"/><circle cx={point[0]} cy={point[1]} r="6" fill="#fff" stroke="#e58635" strokeWidth="3"/></g>})}<line x1={lineStart[0]} y1={lineStart[1]} x2={lineEnd[0]} y2={lineEnd[1]} stroke="#147ce5" strokeWidth="4"/><text x="24" y="30" fill="#876f59">ŷ = {formatNumber(intercept)} + {formatNumber(slope)}x</text></svg></div></div>
}

function MarkovDemo(){
  const [retention,setRetention]=useState(.82),[returnRate,setReturnRate]=useState(.25),[distribution,setDistribution]=useState([.8,.2]),[step,setStep]=useState(0)
  const stationaryActive=returnRate/(1-retention+returnRate),stationary=[stationaryActive,1-stationaryActive]
  const advance=(times=1)=>{let next=[...distribution];for(let index=0;index<times;index++)next=[retention*next[0]+returnRate*next[1],(1-retention)*next[0]+(1-returnRate)*next[1]];setDistribution(next);setStep(value=>value+times)}
  const reset=()=>{setDistribution([.8,.2]);setStep(0)}
  return <div className="case-demo demo-layout"><div className="demo-controls"><span className="demo-label">编辑转移矩阵 P</span><div className="demo-quick-actions"><button onClick={()=>{setRetention(.9);setReturnRate(.35);reset()}}>高活跃</button><button onClick={()=>{setRetention(.6);setReturnRate(.12);reset()}}>高流失</button><button onClick={()=>{setRetention(.75);setReturnRate(.55);reset()}}>高回流</button></div><DemoRange label="活跃留存率" value={retention} min={.4} max={.98} step={.01} onChange={value=>{setRetention(value);reset()}}/><DemoRange label="沉默回流率" value={returnRate} min={.02} max={.7} step={.01} onChange={value=>{setReturnRate(value);reset()}}/><div className="demo-matrix markov-matrix"><span>P · xₜ = xₜ₊₁</span><div>{[retention,returnRate,1-retention,1-returnRate].map((value,index)=><i key={index}>{formatNumber(value)}</i>)}</div></div><div className="demo-actions"><button onClick={()=>advance(1)}>推进 1 期</button><button onClick={()=>advance(10)}>推进 10 期</button><button onClick={reset}>重置</button></div></div><div className="demo-stage markov-stage"><header><b>第 {step} 期状态分布</b><span>目标稳态 π 满足 Pπ=π</span></header><div className="state-comparison"><section><span>当前分布 xₜ</span><DistributionBars values={distribution}/></section><section><span>理论稳态 π</span><DistributionBars values={stationary}/></section></div><div className="markov-flow"><div><b>活跃</b><strong>{formatNumber(distribution[0]*100)}%</strong></div><span>⇄</span><div><b>沉默</b><strong>{formatNumber(distribution[1]*100)}%</strong></div></div><p>当前与稳态的距离：<b>{formatNumber(Math.abs(distribution[0]-stationary[0]))}</b></p></div></div>
}
function DistributionBars({values}:{values:number[]}){return <div className="distribution-bars"><i style={{width:`${values[0]*100}%`}}/><i style={{width:`${values[1]*100}%`}}/><small>活跃 {formatNumber(values[0]*100)}%</small><small>沉默 {formatNumber(values[1]*100)}%</small></div>}

type SecretShare = { x: number; y: number }

function SecretSharingDemo(){
  const [secret,setSecret]=useState(42)
  const [coefficientA,setCoefficientA]=useState(17)
  const [coefficientB,setCoefficientB]=useState(9)
  const [selected,setSelected]=useState<number[]>([1,3,5])
  const shares:SecretShare[]=Array.from({length:5},(_,index)=>{
    const x=index+1
    return {x,y:modPrime(secret+coefficientA*x+coefficientB*x*x)}
  })
  const selectedShares=selected.map(x=>shares[x-1])
  const vandermonde=selectedShares.map(share=>[1,share.x,modPrime(share.x*share.x)])
  const recovered=selectedShares.length===3?solveModularSystem(vandermonde,selectedShares.map(share=>share.y)):null
  const xs=selectedShares.map(share=>share.x)
  const determinant=xs.length===3?modPrime((xs[1]-xs[0])*(xs[2]-xs[0])*(xs[2]-xs[1])):null
  const toggleShare=(x:number)=>setSelected(current=>current.includes(x)?current.filter(value=>value!==x):current.length<3?[...current,x].sort((left,right)=>left-right):current)
  const generateScheme=()=>{
    setSecret(Math.floor(Math.random()*97))
    setCoefficientA(Math.floor(Math.random()*97))
    setCoefficientB(Math.floor(Math.random()*97))
    setSelected([1,3,5])
  }
  return <div className="case-demo demo-layout secret-sharing-demo">
    <div className="demo-controls secret-sharing-controls">
      <span className="demo-label">设计 3-of-5 门限方案（仅供教学）</span>
      <div className="demo-quick-actions"><button onClick={()=>{setSecret(42);setCoefficientA(17);setCoefficientB(9);setSelected([1,3,5])}}>恢复示例</button><button onClick={generateScheme}>随机生成方案</button></div>
      <DemoRange label="秘密 s" value={secret} min={0} max={96} step={1} onChange={setSecret}/>
      <DemoRange label="随机系数 a₁" value={coefficientA} min={0} max={96} step={1} onChange={setCoefficientA}/>
      <DemoRange label="随机系数 a₂" value={coefficientB} min={0} max={96} step={1} onChange={setCoefficientB}/>
      <div className="secret-polynomial"><span>份额生成多项式</span><strong>f(x) = {secret} + {coefficientA}x + {coefficientB}x²</strong><p>所有结果都取模 {SECRET_PRIME}，运算位于有限域 GF({SECRET_PRIME})。</p></div>
      <div className={`secret-threshold-status ${selected.length===3?'ready':''}`}><span>当前已选份额</span><strong>{selected.length} / 3</strong><p>{selected.length===3?'达到门限，可以唯一恢复次数不超过 2 的多项式。':'低于门限：方程数量少于未知数，秘密不能唯一确定。'}</p></div>
    </div>
    <div className="demo-stage secret-sharing-stage">
      <header><b>分发 5 份，选择任意 3 份恢复</b><span>点击份额卡片进行选择或取消</span></header>
      <div className="secret-share-grid" aria-label="五份秘密份额">{shares.map(share=>{
        const active=selected.includes(share.x)
        return <button key={share.x} disabled={!active && selected.length === 3} className={active?'selected':''} aria-pressed={active} onClick={()=>toggleShare(share.x)}><span>P{share.x}</span><strong>({share.x}, {share.y})</strong><small>{active?'点击取消':selected.length === 3?'先取消一份':'点击选择'}</small></button>
      })}</div>
      <div className="secret-share-plot">
        <svg viewBox="0 0 640 330" role="img" aria-label="有限域中五个秘密份额的位置图"><title>五份秘密份额</title><desc>横轴是参与者编号 x，纵轴是取模 97 后的份额值 y，选中的三个点用于恢复秘密。</desc><rect width="640" height="330" rx="18" fill="#f8f7ff"/>{[0,24,48,72,96].map(value=>{const y=292-value/96*236;return <g key={value}><line x1="58" y1={y} x2="600" y2={y} stroke="#ddd9f1"/><text x="20" y={y+5} fill="#7d7895">{value}</text></g>})}<line x1="58" y1="56" x2="58" y2="292" stroke="#77718d" strokeWidth="1.5"/><line x1="58" y1="292" x2="600" y2="292" stroke="#77718d" strokeWidth="1.5"/>{shares.map(share=>{const x=80+(share.x-1)*126,y=292-share.y/96*236,active=selected.includes(share.x);return <g key={share.x}><line x1={x} y1="292" x2={x} y2={y} stroke={active?'#6756dd':'#c8c4d8'} strokeDasharray="4 6"/><circle cx={x} cy={y} r={active?9:7} fill={active?'#6756dd':'#fff'} stroke={active?'#6756dd':'#8d88a0'} strokeWidth="3"/><text x={x-8} y="315" fill="#686278">{share.x}</text><text x={x+11} y={y-8} fill={active?'#5944cd':'#77718d'}>P{share.x} ({share.x},{share.y})</text></g>})}<text x="580" y="317" fill="#686278">x</text><text x="28" y="42" fill="#686278">y</text></svg>
        <p>有限域中的“多项式”不是普通连续曲线；实验用离散份额点展示分发结果。</p>
      </div>
      {selectedShares.length<3?<div className="secret-recovery-empty"><span>还差 {3-selectedShares.length} 份</span><strong>暂时不能建立唯一可解的 3 × 3 方程组</strong><p>当前只有 {selectedShares.length} 条方程，却有 s、a₁、a₂ 三个未知数。请再选择份额。</p></div>:<div className="secret-recovery-panel">
        <div className="secret-recovery-heading"><div><span>由三份数据建立线性方程组</span><h3>系数矩阵 V 是范德蒙矩阵</h3></div><div><small>det(V) mod {SECRET_PRIME}</small><strong>{determinant}</strong></div></div>
        <div className="secret-equation"><SecretMatrix values={vandermonde} label="V：范德蒙矩阵"/><b>×</b><SecretMatrix values={[["s"],["a₁"],["a₂"]]} label="未知系数 c" vector/><b>=</b><SecretMatrix values={selectedShares.map(share=>[share.y])} label="份额向量 y" vector/></div>
        <p className="secret-vandermonde-note">每行都是 <b>[1, xᵢ, xᵢ²]</b>。列依次由 x 的 0、1、2 次幂组成，因此 V 是范德蒙矩阵；三个 xᵢ 互不相同时，det(V) ≠ 0。</p>
        {recovered&&<div className="secret-recovered-values"><div><span>恢复秘密 s</span><strong>{recovered[0]}</strong></div><div><span>恢复 a₁</span><strong>{recovered[1]}</strong></div><div><span>恢复 a₂</span><strong>{recovered[2]}</strong></div><p>{recovered[0]===secret&&recovered[1]===coefficientA&&recovered[2]===coefficientB?'恢复成功：任意三份都确定同一个多项式。':'请检查有限域运算。'}</p></div>}
      </div>}
    </div>
  </div>
}

function SecretMatrix({values,label,vector=false}:{values:Array<Array<number|string>>;label:string;vector?:boolean}){
  return <div className="secret-matrix-group"><span>{label}</span><div className={`secret-matrix ${vector?'column-vector':''}`}>{values.map((row,rowIndex)=><div key={rowIndex}>{row.map((value,columnIndex)=><i key={`${rowIndex}-${columnIndex}`}>{value}</i>)}</div>)}</div></div>
}


const DEFAULT_IMAGE_SIZE=64
const DEFAULT_RANK=8
const MAX_IMAGE_DIMENSION=128
const LENA_IMAGE_PATH=`${import.meta.env.BASE_URL}images/lena-64.png`
const sourceImage=Array.from({length:DEFAULT_IMAGE_SIZE},(_,row)=>Array.from({length:DEFAULT_IMAGE_SIZE},(_,column)=>(row+column)/(DEFAULT_IMAGE_SIZE*2-2)))
function SvdDemo(){
  const [imageMatrix,setImageMatrix]=useState(sourceImage)
  const [defaultImage,setDefaultImage]=useState(sourceImage)
  const [fileName,setFileName]=useState('Lena 灰度测试图（64 × 64）')
  const [rank,setRank]=useState(DEFAULT_RANK)
  const [loadError,setLoadError]=useState('')
  const showingDefault=useRef(true)
  const rows=imageMatrix.length,columns=imageMatrix[0].length,maxRank=Math.min(24,rows,columns)
  const reconstructed=useMemo(()=>lowRankApproximation(imageMatrix,rank),[imageMatrix,rank])
  const originalParameters=rows*columns,parameters=rank*(rows+columns+1)
  const rmse = useMemo(() => {
    let squaredError = 0
    imageMatrix.forEach((row, i) => row.forEach((pixel, j) => {
      squaredError += (pixel - reconstructed[i][j]) ** 2
    }))
    return Math.sqrt(squaredError / originalParameters)
  }, [imageMatrix, reconstructed, originalParameters])
  useEffect(()=>{const image=new Image();image.onload=()=>{const matrix=imageToGrayscaleMatrix(image,DEFAULT_IMAGE_SIZE,DEFAULT_IMAGE_SIZE);setDefaultImage(matrix);if(showingDefault.current)setImageMatrix(matrix)};image.onerror=()=>setLoadError('内置 Lena 图片读取失败。');image.src=LENA_IMAGE_PATH},[])
  const handleImageUpload=(event:ChangeEvent<HTMLInputElement>)=>{
    const file=event.currentTarget.files?.[0]
    event.currentTarget.value=''
    if(!file)return
    if(!file.type.startsWith('image/')){setLoadError('请选择 JPG、PNG、WebP 等图片文件。');return}
    const url=URL.createObjectURL(file),image=new Image()
    image.onload=()=>{
      const scale=Math.min(1,MAX_IMAGE_DIMENSION/image.naturalWidth,MAX_IMAGE_DIMENSION/image.naturalHeight)
      const width=Math.max(2,Math.round(image.naturalWidth*scale)),height=Math.max(2,Math.round(image.naturalHeight*scale))
      const matrix=imageToGrayscaleMatrix(image,width,height)
      showingDefault.current=false;setImageMatrix(matrix);setFileName(file.name);setRank(Math.min(DEFAULT_RANK,width,height,24));setLoadError('');URL.revokeObjectURL(url)
    }
    image.onerror=()=>{setLoadError('图片读取失败，请换一个文件重试。');URL.revokeObjectURL(url)}
    image.src=url
  }
  const resetImage=()=>{showingDefault.current=true;setImageMatrix(defaultImage);setFileName('Lena 灰度测试图（64 × 64）');setRank(DEFAULT_RANK);setLoadError('')}
  return <div className="case-demo demo-layout"><div className="demo-controls"><span className="demo-label">导入图片并执行截断 SVD</span><label className="svd-upload"><input type="file" accept="image/*" onChange={handleImageUpload}/><span>选择本地图片</span><small title={fileName}>{fileName}</small></label><p className="svd-file-note">图片仅在本机浏览器中处理；最长边会缩放至 {MAX_IMAGE_DIMENSION} 像素并自动转为灰度。</p>{loadError&&<p className="svd-load-error" role="alert">{loadError}</p>}<div className="demo-quick-actions"><button onClick={()=>setRank(Math.min(4,maxRank))}>低秩 4</button><button onClick={()=>setRank(Math.min(8,maxRank))}>平衡 8</button><button onClick={()=>setRank(Math.min(16,maxRank))}>清晰 16</button></div><DemoRange label="保留秩 k" value={rank} min={1} max={maxRank} step={1} onChange={setRank}/><div className="pca-metrics"><div><span>原始像素参数</span><strong>{originalParameters}</strong></div><div><span>SVD 参数</span><strong>{parameters}</strong></div><div><span>参数占比</span><strong>{formatNumber(parameters/originalParameters*100)}%</strong></div><div><span>重构 RMSE</span><strong>{formatNumber(rmse)}</strong></div></div><button className="svd-reset" type="button" onClick={resetImage}>恢复内置示例</button><div className="normal-equation">Aₖ = Σᵏᵢ₌₁ σᵢuᵢvᵢᵀ</div></div><div className="demo-stage"><header><b>{columns} × {rows} 灰度图 · 秩 {rank} 重构</b><span>拖动 k，观察轮廓与细节逐步恢复</span></header><div className="image-comparison"><section><span>原始灰度矩阵 A</span><MatrixImageCanvas matrix={imageMatrix} label="导入图片转换后的原始灰度图"/></section><section><span>低秩近似 Aₖ</span><MatrixImageCanvas matrix={reconstructed} label={`保留秩 ${rank} 的 SVD 重构灰度图`}/></section></div></div></div>
}

function imageToGrayscaleMatrix(image:HTMLImageElement,width:number,height:number){
  const canvas=document.createElement('canvas');canvas.width=width;canvas.height=height
  const context=canvas.getContext('2d');if(!context)return Array.from({length:height},()=>Array(width).fill(0))
  context.imageSmoothingEnabled=true;context.imageSmoothingQuality='high';context.drawImage(image,0,0,width,height)
  const pixels=context.getImageData(0,0,width,height).data
  return Array.from({length:height},(_,row)=>Array.from({length:width},(_,column)=>{
    const offset=(row*width+column)*4,alpha=pixels[offset+3]/255
    const luminance=(.2126*pixels[offset]+.7152*pixels[offset+1]+.0722*pixels[offset+2])/255
    return luminance*alpha+(1-alpha)
  }))
}
function MatrixImageCanvas({matrix,label}:{matrix:number[][];label:string}){
  const canvasRef=useRef<HTMLCanvasElement>(null)
  useEffect(()=>{const canvas=canvasRef.current;if(!canvas)return;const rows=matrix.length,columns=matrix[0].length;canvas.width=columns;canvas.height=rows;const context=canvas.getContext('2d');if(!context)return;const image=context.createImageData(columns,rows);matrix.forEach((row,rowIndex)=>row.forEach((value,columnIndex)=>{const gray=Math.round(clamp(value)*255),offset=(rowIndex*columns+columnIndex)*4;image.data[offset]=gray;image.data[offset+1]=gray;image.data[offset+2]=gray;image.data[offset+3]=255}));context.putImageData(image,0,0)},[matrix])
  return <canvas ref={canvasRef} className="svd-image-canvas" role="img" aria-label={label}/>
}

function lowRankApproximation(matrix:number[][],rank:number){
  const rows=matrix.length,columns=matrix[0].length,residual=matrix.map(row=>[...row]),result=Array.from({length:rows},()=>Array(columns).fill(0))
  for(let component=0;component<rank;component++){let v=Array.from({length:columns},(_,index)=>Math.sin((index+1)*(component+1)+.7));v=normalize(v);let u:number[]=[]
    for(let iteration=0;iteration<45;iteration++){u=normalize(residual.map(row=>dotProduct(row,v)));v=normalize(Array.from({length:columns},(_,column)=>residual.reduce((sum,row,rowIndex)=>sum+row[column]*u[rowIndex],0)))}
    const projected=residual.map(row=>dotProduct(row,v)),sigma=dotProduct(u,projected);if(Math.abs(sigma)<1e-9)break
    for(let row=0;row<rows;row++)for(let column=0;column<columns;column++){const value=sigma*u[row]*v[column];result[row][column]+=value;residual[row][column]-=value}
  }
  return result
}
function normalize(vector:number[]){const norm=Math.hypot(...vector);return norm<1e-12?vector.map(()=>0):vector.map(value=>value/norm)}
function dotProduct(left:number[],right:number[]){return left.reduce((sum,value,index)=>sum+value*right[index],0)}
function clamp(value:number){return Math.max(0,Math.min(1,value))}

function cosineSimilarity(left:number[],right:number[]){const dot=left.reduce((sum,value,index)=>sum+value*right[index],0);return dot/(Math.hypot(...left)*Math.hypot(...right))}
