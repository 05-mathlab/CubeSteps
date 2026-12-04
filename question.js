// 各問は「形の予想」1欄と「理由」で構成する。
// 正誤判定には、表示する欄の id と answers のキーが完全に一致する必要がある。
const proofText = text => ({ type: "text", text });
const proofInput = id => ({ type: "input", id });
const proofSelect = (id, options) => ({
    type: "select",
    id,
    placeholder: "選択する",
    options
});
const proofAnswerReference = (sourceAnswerId, placeholder) => ({
    type: "answerReference",
    sourceAnswerId,
    placeholder
});
const proofPoint = name => ({ type: "point", name });
const proofEdge = (startName, endName) => ({
    type: "edge",
    startName,
    endName
});
// 解答の参照文字と端点を、1本の線分として表示する。
const proofAnswerEdge = (sourceAnswerId, startName, endName) => ({
    ...proofEdge(startName, endName),
    startAnswerId: sourceAnswerId
});
const proofFace = (...pointNames) => ({
    type: "face",
    pointNames
});

window.questionAppData = {
    initialQuestionNumber: 1,
    questions: [
        {
            number: 1,
            status: "ready",
            title: "問題1",
            text: "この立方体を3点A、C、Fを通る平面で切るとき、切断面の形を答えなさい。また、その理由を右の空欄を埋めて説明しなさい。",
            cuttingPoints: ["A", "C", "F"],
            prediction: {
                label: "切断面の形",
                type: "input",
                id: "blank1",
                placeholder: "形を入力"
            },
            proofLines: [
                {
                    parts: [
                        proofText("立方体の面"),
                        proofFace("A","B","C","D"),
                        proofText("、"),
                        proofFace("B","C","G","F"),
                        proofText("、"),
                        proofFace("A","B","F","E"),
                        proofText("は"),
                        proofSelect("blank2", [
                            "合同な正方形",
                            "大きさの異なる正方形",
                            "相似な四角形"
                        ]),
                        proofText("であり、"),
                        proofEdge("A", "C"),
                        proofText("、"),
                        proofEdge("C","F"),
                        proofText("、"),
                        proofEdge("F","A"),
                        proofText("はいずれもそれぞれの面の"),
                        proofSelect("blank3", [
                            "対角線",
                            "辺",
                            "高さ"
                        ]),
                        proofText("である。")
                    ]
                },
                {
                    parts: [
                        proofText("「"),
                        proofAnswerReference("blank2"),
                        proofText("」の「"),
                        proofAnswerReference("blank3"),
                        proofText("」の長さは等しいので、"),
                        proofEdge("A","C"),
                        proofText("=C"),
                        proofInput("blank4"),
                        proofText("="),
                        proofInput("blank5"),
                        proofText("となる。")

                    ]
                },
                {
                    parts: [
                        proofText("切断面は"),
                        proofFace("A", "C", "F"),
                        proofText("であり、「"),
                        proofAnswerReference("blank1"),
                        proofText("」である。")
                    ]
                }
            ],
            answers: {
                blank1: ["正三角形"],
                blank2: ["合同な正方形"],
                blank3: ["対角線"],
                blank4: ["F"],
                blank5: ["FA", "AF"]
            }
        },
        {
            number: 2,
            status: "ready",
            title: "問題2",
            text: "この立方体を3点I、J、Fを通る平面で切るとき、切断面の形を答えなさい。また、その理由を右の空欄を埋めて説明しなさい。",
            cuttingPoints: ["I", "J", "F"],
            prediction: {
                label: "切断面の形",
                type: "input",
                id: "blank1",
                placeholder: "形を入力"
            },
            proofLines: [
                {
                    parts: [
                        proofFace("I","B","F"),
                        proofText("と"),
                        proofFace("J","B","F"),
                        proofText("において、立方体の面は正方形だから、∠I "),
                        proofInput("blank2"),
                        proofText("="),
                        proofInput("blank3"),
                        proofText("=90°である。")
                    ]
                },
                {
                    parts: [
                        proofPoint("I"),
                        proofText("、"),
                        proofPoint("J"),
                        proofText("はそれぞれ"),
                        proofEdge("A","B"),
                        proofText("、"),
                        proofEdge("B","C"),
                        proofText("の中点で"),
                        proofEdge("A","B"),
                        proofText("="),
                        proofEdge("B","C"),
                        proofText("だからI "),
                        proofInput("blank4"),
                        proofText("="),
                        proofInput("blank5"),
                        proofText("。また、"),
                        proofEdge("B","F"),
                        proofText("は共通なので、"),
                        proofSelect("theoremAnswer", [
                            "3組の辺がそれぞれ等しい",
                            "2組の辺とその間の角がそれぞれ等しい",
                            "1組の辺とその両端の角がそれぞれ等しい"
                        ]),
                        proofText("ことから、"),
                        proofInput("blank6"),
                        proofText("である。")
                    ]
                },
                {
                    parts: [
                        proofText("合同な図形において対応する辺の長さは等しいので、"),
                        proofInput("blank7"),
                        proofText("。切断面は"),
                        proofFace("I","J","F"),
                        proofText("で2辺が等しい。したがって、切断面は「"),
                        proofAnswerReference("blank1"),
                        proofText("」である。")
                    ]
                }
            ],
            answerPrefixes: {
                blank2: "∠I"
            },
            answers: {
                blank1: ["二等辺三角形"],
                theoremAnswer: ["2組の辺とその間の角がそれぞれ等しい"],
                blank2: ["BF"],
                blank3: ["∠JBF"],
                blank4: ["B"],
                blank5: ["JB"],
                blank6: ["△IBF≡△JBF", "△JBF≡△IBF"],
                blank7: ["IF=JF", "JF=IF", "FI=FJ", "FJ=FI"]
            }
        },
        {
            number: 3,
            status: "ready",
            title: "問題3",
            text: "この立方体を3点I、J、Sを通る平面で切るとき、切断面の形を答えなさい。また、その理由を右の空欄を埋めて説明しなさい。",
            cuttingPoints: ["I", "J", "S"],
            prediction: {
                label: "切断面の形",
                type: "input",
                id: "blank1",
                placeholder: "形を入力"
            },
            proofLines: [
                {
                    parts: [
                        proofText("辺"),
                        proofEdge("B","A"),
                        proofText("、"),
                        proofEdge("B","C"),
                        proofText("、"),
                        proofEdge("B","F"),
                        proofText("は互いに垂直で長さが等しく、"),
                        proofPoint("I"),
                        proofText("、"),
                        proofPoint("J"),
                        proofText("、"),
                        proofPoint("S"),
                        proofText("はそれぞれの中点だから、"),
                        proofEdge("I","B"),
                        proofText("=J"),
                        proofInput("blank2"),
                        proofText("="),
                        proofInput("blank3"),
                        proofText("である。")
                    ]
                },
                {
                    parts: [
                        proofFace("I","B","J"),
                        proofText("、"),
                        proofFace("J","B","S"),
                        proofText("、"),
                        proofFace("S","B","I"),
                        proofText("は"),
                        proofPoint("B"),
                        proofText("を直角とする三角形で、"),
                        proofSelect("theoremAnswer", [
                            "3組の辺がそれぞれ等しい",
                            "2組の辺とその間の角がそれぞれ等しい",
                            "1組の辺とその両端の角がそれぞれ等しい"
                        ]),
                        proofText("ので、△"),
                        proofFace("S","B","I"),
                        proofText("△I"),
                        proofInput("blank4"),
                        proofText("≡"),
                        proofInput("blank5"),
                        proofText("である。")
                    ]
                },
                {
                    parts: [
                        proofText("合同な図形において対応する辺の長さは等しいから、"),
                        proofEdge("I","J"),
                        proofText("=J"),
                        proofInput("blank6"),
                        proofText("="),
                        proofInput("blank7"),
                        proofText("。切断面は"),
                        proofFace("I","J","S"),
                        proofText("で3辺が等しい。したがって、切断面は「"),
                        proofAnswerReference("blank1"),
                        proofText("」である。")
                    ]
                }
            ],
            answerPrefixes: {
                blank4: "△SBI≡△I",
                blank5: "△SBI≡"
            },
            answers: {
                blank1: ["正三角形"],
                theoremAnswer: ["2組の辺とその間の角がそれぞれ等しい"],
                blank2: ["B"],
                blank3: ["SB"],
                blank4: ["BJ"],
                blank5: ["△JBS"],
                blank6: ["S"],
                blank7: ["SI"]
            }
        },
        {
            number: 4,
            status: "ready",
            title: "問題4",
            text: "この立方体を3点E、L、Gを通る平面で切るとき、切断面の形を答えなさい。また、その理由を右の空欄を埋めて説明しなさい。",
            cuttingPoints: ["E", "L", "G"],
            prediction: {
                label: "切断面の形",
                type: "input",
                id: "blank1",
                placeholder: "形を入力"
            },
            proofLines: [
                {
                    parts: [
                        proofFace("A","C","D"),
                        proofText("で"),
                        proofPoint("L"),
                        proofText("、"),
                        proofPoint("K"),
                        proofText("はそれぞれ"),
                        proofEdge("A","D"),
                        proofText("、"),
                        proofEdge("C","D"),
                        proofText("の中点だから、"),
                        proofSelect("theoremAnswer", [
                            "中点連結定理",
                            "円周角の定理",
                            "三平方の定理"
                        ]),
                        proofText("より、L"),
                        proofInput("blank2"),
                        proofText("∥"),
                        proofInput("blank3"),
                        proofText("…①")
                    ]
                },
                {
                    parts: [
                        proofText("この立体は立方体であるから、"),
                        proofEdge("A","E"),
                        proofText("∥"),
                        proofEdge("C","G"),
                        proofText("、"),
                        proofEdge("A","E"),
                        proofText("="),
                        proofEdge("C","G"),
                        proofText("より、1組の対辺が平行で、その長さが等しいため、四角形"),
                        proofFace("A","E","G","C"),
                        proofText("は"),
                        proofSelect("theoremAnswer2",[
                            "ひし形",
                            "平行四辺形",
                            "正方形"
                        ]),
                        proofText("である。よって"),
                        proofEdge("A","C"),
                        proofInput("blank4"),
                        proofEdge("E","G"),
                        proofText("…②")
                    ]
                },
                {
                    parts: [
                        proofText("①②よりL"),
                        proofInput("blank5"),
                        proofText("∥"),
                        proofInput("blank6"),
                        proofText("となる。したがって、切断面の四角形"),
                        proofFace("L","K","G","E"),
                        proofText("は「"),
                        proofAnswerReference("blank1"),
                        proofText("」である。")
                    ]
                }
            ],
            answers: {
                blank1: ["台形"],
                theoremAnswer: ["中点連結定理"],
                blank2: ["K"],
                blank3: ["AC","CA"],
                theoremAnswer2: ["平行四辺形"],
                blank4: ["∥"],
                blank5: ["K"],
                blank6: ["EG"]
            }
        },
        {
            number: 5,
            status: "ready",
            title: "問題5",
            text: "この立方体を3点R、S、Tを通る平面で切るとき、切断面の形を答えなさい。また、その理由を右の空欄を埋めて説明しなさい。",
            cuttingPoints: ["R", "S", "T"],
            prediction: {
                label: "切断面の形",
                type: "input",
                id: "blank1",
                placeholder: "形を入力"
            },
            proofLines: [
                {
                    parts: [
                        proofText("点"),
                        proofPoint("R"),
                        proofText("、"),
                        proofPoint("S"),
                        proofText("はそれぞれ辺"),
                        proofEdge("A","E"),
                        proofText("、"),
                        proofEdge("B","F"),
                        proofText("の中点であり、面"),
                        proofFace("A","E","F","B"),
                        proofText("は正方形であるから、"),
                        proofEdge("A","R"),
                        proofText("∥"),
                        proofEdge("B","S"),
                        proofText("、"),
                        proofEdge("A","R"),
                        proofInput("blank2"),
                        proofEdge("B","S")
                    ]
                },
                {
                    parts: [
                        proofText("したがって、1組の対辺が平行で、その長さが等しいから、四角形"),
                        proofFace("A","R","S","B"),
                        proofText("は"),
                        proofSelect("theoremAnswer",[
                            "ひし形",
                            "平行四辺形",
                            "正方形"
                        ]),
                        proofText("である。したがって、"),
                        proofEdge("A","B"),
                        proofText("∥"),
                        proofEdge("R","S"),
                        proofText("、"),
                        proofEdge("A","B"),
                        proofInput("blank3"),
                        proofEdge("R","S"),
                        proofText("である。")
                    ]
                },
                {
                    parts: [
                        proofText("ほかの3辺も同様にして、"),
                        proofEdge("S","T"),
                        proofText("="),
                        proofEdge("B","C"),
                        proofText("、"),
                        proofEdge("T","U"),
                        proofText("="),
                        proofEdge("C","D"),
                        proofText("、"),
                        proofEdge("U","R"),
                        proofText("="),
                        proofEdge("D","A")
                    ]
                },
                {
                    parts: [
                        proofText("さらに、"),
                        proofEdge("R","S"),
                        proofText("∥"),
                        proofEdge("A","B"),
                        proofText("、"),
                        proofEdge("S","T"),
                        proofText("∥"),
                        proofEdge("B","C"),
                        proofText("、"),
                        proofEdge("T","U"),
                        proofText("∥"),
                        proofEdge("C","D"),
                        proofText("、"),
                        proofEdge("U","R"),
                        proofText("∥"),
                        proofEdge("D","A"),
                        proofText("で、四角形"),
                        proofFace("A","B","C","D"),
                        proofText("のすべての角は直角だから、四角形"),
                        proofFace("R","S","T","U"),
                        proofText("のすべての角も"),
                        proofInput("blank4"),
                        proofText("である。したがって、切断面は「"),
                        proofAnswerReference("blank1"),
                        proofText("」である。")
                    ]
                }
            ],
            answers: {
                blank1: ["正方形"],
                theoremAnswer: ["平行四辺形"],
                blank2: ["="],
                blank3: ["="],
                blank4: ["90°", "90度","直角"]
            }
        },
        {
            number: 6,
            status: "ready",
            title: "問題6",
            text: "この立方体を3点D、M、Nを通る平面で切るとき、切断面の形を答えなさい。また、その理由を右の空欄を埋めて説明しなさい。",
            cuttingPoints: ["D", "M", "N"],
            figureGuide: "証明中の点名V・W・P_③・P_④を押すと、補助点と必要な延長線を表示できます。",
            auxiliaryPoints: [
                {
                    name: "V",
                    onLine: ["H", "E"],
                    fraction: 1.5,
                    constructionSegments: [["N", "V"], ["H", "V"]]
                },
                {
                    name: "W",
                    onLine: ["H", "G"],
                    fraction: 1.5,
                    constructionSegments: [["M", "W"], ["H", "W"]]
                },
                {
                    name: "P_③",
                    onLine: ["A", "E"],
                    fraction: 2 / 3,
                    requires: ["V"],
                    constructionSegments: [["D", "V"]]
                },
                {
                    name: "P_④",
                    onLine: ["C", "G"],
                    fraction: 2 / 3,
                    requires: ["W"],
                    constructionSegments: [["D", "W"]]
                }
            ],
            prediction: {
                label: "切断面の形",
                type: "input",
                id: "blank1",
                placeholder: "形を入力"
            },
            proofLines: [
                {
                    parts: [
                        proofPoint("M"),
                        proofText("、"),
                        proofPoint("N"),
                        proofText("は立方体の同じ面上にあるから線分で結び、"),
                        proofEdge("M","N"),
                        proofText("の延長線と"),
                        proofEdge("H","E"),
                        proofText("の延長線の交点を"),
                        proofPoint("V"),
                        proofText("、"),
                        proofEdge("M","N"),
                        proofText("の延長線と"),
                        proofEdge("H","G"),
                        proofText("の延長線の交点を"),
                        proofPoint("W"),
                        proofText("とする。")
                    ]
                },
                {
                    parts: [
                        proofFace("D","V","W"),
                        proofText("は3点"),
                        proofPoint("D"),
                        proofText("、"),
                        proofPoint("M"),
                        proofText("、"),
                        proofPoint("N"),
                        proofText("を含む面であるから、この"),
                        proofFace("D","V","W"),
                        proofText("と立方体の辺との交点を考える。")
                 ]
                },
                {
                    parts: [
                        proofEdge("D","V"),
                        proofText("と"),
                        proofEdge("A","E"),
                        proofText("の交点を"),
                        proofPoint("P_③"),
                        proofText("、"),
                        proofEdge("D","W"),
                        proofText("と"),
                        proofInput("blank2"),
                        proofText("の交点を"),
                        proofPoint("P_④"),
                        proofText("とする。")
                    ]
                },
                {
                    parts: [
                        proofPoint("D"),
                        proofText("、"),
                        proofPoint("P_③"),
                        proofText("、"),
                        proofPoint("M"),
                        proofText("、"),
                        proofPoint("N"),
                        proofText("、"),
                        proofPoint("P_④"),
                        proofText("、"),
                        proofPoint("D"),
                        proofText("はそれぞれ立方体の同じ面上にあるから線分で結び、切断面は線分"),
                        proofEdge("D","P_③"),
                        proofText("、"),
                        proofPoint("P_③"),
                        proofInput("blank3"),
                        proofText("、"),
                        proofInput("blank4"),
                        proofText("、"),
                        proofEdge("N","P_④"),
                        proofText("、"),
                        proofEdge("D","P_④"),
                        proofText("で囲まれた「"),
                        proofAnswerReference("blank1"),
                        proofText("」となる。")
                    ]
                        
                }
            ],
            answers: {
                blank1: ["五角形"],
                blank2: ["CG","GC"],
                blank3: ["M"],
                blank4: ["MN","NM"]
            }
        },
        {
            number: 7,
            status: "ready",
            title: "問題7",
            text: "この立方体を3点A、D、Fを通る平面で切るとき、切断面の形を答えなさい。また、その理由を右の空欄を埋めて説明しなさい。",
            cuttingPoints: ["A", "D", "F"],
            prediction: {
                label: "切断面の形",
                type: "input",
                id: "blank1",
                placeholder: "形を入力"
            },
            proofLines: [
                {
                    parts: [
                        proofText("上面"),
                        proofFace("A","B","C","D"),
                        proofText("と底面"),
                        proofFace("E","F","G","H"),
                        proofText("は平行で、切断面は上面と"),
                        proofEdge("A","D"),
                        proofText("で交わる。したがって"),
                        proofSelect("theoremAnswer", [
                            "平行な2平面を1つの平面で切ると交線は平行",
                            "中点連結定理",
                            "三平方の定理"
                        ]),
                        proofText("より、底面で"),
                        proofPoint("F"),
                        proofText("を通る交線は"),
                        proofEdge("A","D"),
                        proofText("に平行な"),
                        proofInput("blank2"),
                        proofText("である。したがって切り口は四角形"),
                        proofFace("A","D","G","F"),
                        proofText("である。")
                    ]
                },
                {
                    parts: [
                        proofText("四角形"),
                        proofFace("A","D","G","F"),
                        proofText("について、"),
                        proofEdge("A","D"),
                        proofText("∥"),
                        proofEdge("F","G"),
                        proofText("、"),
                        proofEdge("A","D"),
                        proofText("="),
                        proofEdge("F","G"),
                        proofText("より、1組の対辺が平行で、その長さが等しいため、四角形"),
                        proofFace("A","D","G","F"),
                        proofText("は"),
                        proofSelect("theoremAnswer2",[
                            "ひし形",
                            "平行四辺形",
                            "正方形"
                        ]),
                        proofText("である。")
                    ]
                },
                {
                    parts: [
                        proofText("また、"),
                        proofEdge("A","D"),
                        proofText("は面"),
                        proofFace("A","B","F","E"),
                        proofText("に垂直で、"),
                        proofEdge("A","F"),
                        proofText("はその面上にあるから、平面に垂直な直線と平面上の直線の関係より、"),
                        proofInput("blank3"),
                        proofText("。したがって1つの角が直角な平行四辺形であるから、切断面は「"),
                        proofAnswerReference("blank1"),
                        proofText("」である。")
                    ]
                }
            ],
            answers: {
                blank1: ["長方形"],
                theoremAnswer: ["平行な2平面を1つの平面で切ると交線は平行"],
                blank2: ["FG", "線分FG", "GF", "線分GF"],
                theoremAnswer2: ["平行四辺形"],
                blank3: ["AD⊥AF", "AD⊥FA", "DA⊥AF", "DA⊥FA", "AF⊥AD", "AF⊥DA", "FA⊥AD", "FA⊥DA"]
            }
        },
        {
            number: 8,
            status: "ready",
            title: "問題8",
            text: "この立方体を3点K、L、Qを通る平面で切るとき、切断面の形を答えなさい。また、その理由を右の空欄を埋めて説明しなさい。",
            cuttingPoints: ["K", "L", "Q"],
            prediction: {
                label: "切断面の形",
                type: "input",
                id: "blank1",
                placeholder: "形を入力"
            },
            proofLines: [
                {
                    parts: [
                        proofText("点"),
                        proofPoint("L"),
                        proofText("、"),
                        proofPoint("Q"),
                        proofText("はそれぞれ辺"),
                        proofEdge("A","D"),
                        proofText("、"),
                        proofEdge("E","H"),
                        proofText("の中点であり、面"),
                        proofFace("A","D","H","E"),
                        proofText("は正方形であるから、"),
                        proofEdge("L","D"),
                        proofText("∥"),
                        proofEdge("Q","H"),
                        proofText("、"),
                        proofEdge("L","D"),
                        proofInput("blank3"),
                        proofEdge("Q","H")
                    ]
                },
                {
                    parts: [
                        proofText("よって、1組の対辺が平行で、その長さが等しいから、四角形"),
                        proofFace("L","D","H","Q"),
                        proofText("は"),
                        proofSelect("theoremAnswer0",[
                            "ひし形",
                            "平行四辺形",
                            "正方形"
                        ]),
                        proofText("である。したがって、"),
                        proofEdge("L","Q"),
                        proofText("∥"),
                        proofEdge("D","H"),
                        proofText("、"),
                        proofEdge("L","Q"),
                        proofInput("blank5"),
                        proofEdge("D","H"),
                        proofText("である。…①")
                    ]
                },
                {
                    parts: [
                        proofPoint("K"),
                        proofText("を通り"),
                        proofEdge("L","Q"),
                        proofText("に平行な直線が辺"),
                        proofEdge("G","H"),
                        proofText("と交わる点を考える。"),
                    ]
                },
                {
                    parts: [
                        proofText("さきほどと同様にして四角形"),
                        proofFace("D","K","P","H"),
                        proofText("は平行四辺形であるから、"),
                        proofEdge("D","H"),
                        proofText("∥"),
                        proofInput("blank6"),
                        proofText("、"),
                        proofEdge("D","H"),
                        proofText("="),
                        proofAnswerReference("blank6"),
                        proofText("である。…②")
                    ]
                },
                {
                    parts: [
                        proofText("①②より、"),
                        proofEdge("L","Q"),
                        proofText("∥"),
                        proofInput("blank8"),
                        proofText("、"),
                        proofEdge("L","Q"),
                        proofText("="),
                        proofAnswerReference("blank8"),
                        proofText("であるから、切り口は四角形"),
                        proofInput("blank10"),
                        proofText("であり、１組の対辺が平行で、その長さが等しいから、"),
                        proofSelect("theoremAnswer1",[
                            "ひし形",
                            "平行四辺形",
                            "正方形"
                        ])
                    ]
                },
                {
                    parts: [
                        proofEdge("L","K"),
                        proofText("は上面上にあり、"),
                        proofEdge("L","Q"),
                        proofText("は上面に垂直なので、"),
                        proofEdge("L","K"),
                        proofInput("blank11"),
                        proofEdge("L","Q"),
                        proofText("より1角が直角な平行四辺形である。したがって、切断面は「"),
                        proofAnswerReference("blank1"),
                        proofText("」である。")
                    ]
                }
            ],
            answers: {
                blank1: ["長方形"],
                theoremAnswer0: ["平行四辺形"],
                theoremAnswer1: ["平行四辺形"],
                blank3: ["="],
                blank5: ["="],
                blank6: ["KP","PK"],
                blank8: ["KP","PK"],
                blank10: ["LKPQ", "KPQL", "PQLK", "QLKP", "QPKL", "PKLQ", "KLQP", "LQPK"],
                blank11: ["⊥"]
            }
        },
        {
            number: 9,
            status: "ready",
            title: "問題9",
            text: "この立方体を3点E、S、Cを通る平面で切るとき、切断面の形を答えなさい。また、その理由を右の空欄を埋めて説明しなさい。",
            cuttingPoints: ["E", "S", "C"],
            prediction: {
                label: "切断面の形",
                type: "input",
                id: "blank1",
                placeholder: "形を入力"
            },
            proofLines: [
                {
                    parts: [
                        proofText("点"),
                        proofPoint("E"),
                        proofText("、"),
                        proofPoint("S"),
                        proofText("、"),
                        proofPoint("C"),
                        proofText("を通る平面を考える。この平面と面"),
                        proofFace("B","C","G","F"),
                        proofText("との交線は、"),
                        proofInput("blank2"),
                        proofText("である。面"),
                        proofFace("B","C","G","F"),
                        proofText("と面"),
                        proofFace("A","D","H","E"),
                        proofText("は平行であるから、"),
                        proofSelect("theoremAnswer",[
                            "平行な2平面を1つの平面で切ると、その交線は平行",
                            "中点連結定理",
                            "三平方の定理"
                        ]),
                        proofText("より、切断面と面"),
                        proofFace("A","D","H","E"),
                        proofText("との交線は"),
                        proofEdge("S","C"),
                        proofText("に平行である。")
                    ]
                },
                {
                    parts:[
                        proofText("点"),
                        proofPoint("E"),
                        proofText("、直線"),
                        proofEdge("S","C"),
                        proofText("に平行な直線を考える。"),
                    ]
                },
                {
                    parts: [
                        proofText("四角形"),
                        proofFace("S","F","T","C"),
                        proofText("について、点"),
                        proofPoint("S"),
                        proofText("、"),
                        proofPoint("T"),
                        proofText("はそれぞれ辺"),
                        proofEdge("B","F"),
                        proofText("、"),
                        proofEdge("C","G"),
                        proofText("の中点であり、"),
                        proofEdge("B","F"),
                        proofText("∥"),
                        proofEdge("C","G"),
                        proofText("、"),
                        proofEdge("B","F"),
                        proofText("="),
                        proofEdge("C","G"),
                        proofText("であるから、"),
                        proofEdge("S","F"),
                        proofText("∥"),
                        proofEdge("T","C"),
                        proofText("、"),
                        proofEdge("S","F"),
                        proofInput("blank4"),
                        proofEdge("T","C"),
                        proofText("である。したがって、1組の対辺が平行で、その長さが等しいから、四角形"),
                        proofFace("S","F","T","C"),
                        proofText("は"),
                        proofSelect("theoremAnswer2",[
                            "ひし形",
                            "平行四辺形",
                            "正方形"
                        ]),
                        proofText("である。よって"),
                        proofInput("blank5"),
                        proofText("∥"),
                        proofEdge("F","T"),
                        proofText("…①")
                    ]
                },
                {
                    parts: [
                        proofText("次に、四角形"),
                        proofFace("D","U","T","C"),
                        proofText("について、点"),
                        proofPoint("U"),
                        proofText("、"),
                        proofPoint("T"),
                        proofText("はそれぞれ辺"),
                        proofEdge("D","H"),
                        proofText("、"),
                        proofEdge("C","G"),
                        proofText("の中点であり、"),
                        proofEdge("D","H"),
                        proofText("∥"),
                        proofEdge("C","G"),
                        proofText("、"),
                        proofEdge("D","H"),
                        proofText("="),
                        proofEdge("C","G"),
                        proofText("であるから、"),
                        proofEdge("D","U"),
                        proofText("∥"),
                        proofEdge("C","T"),
                        proofText("、"),
                        proofEdge("D","U"),
                        proofInput("blank7"),
                        proofEdge("C","T"),
                        proofText("である。したがって、1組の対辺が平行で、その長さが等しいから、四角形"),
                        proofFace("D","U","T","C"),
                        proofText("は"),
                        proofSelect("theoremAnswer3",[
                            "ひし形",
                            "平行四辺形",
                            "正方形"
                        ]),
                        proofText("である。よって"),
                        proofEdge("D","C"),
                        proofText("∥"),
                        proofInput("blank8"),
                        proofText("、"),
                        proofEdge("D","C"),
                        proofText("="),
                        proofAnswerReference("blank8"),
                        proofText("…②")
                    ]
                },
                {
                    parts: [
                        proofEdge("C","D"),
                        proofText("∥"),
                        proofEdge("E","F"),
                        proofText("、"),
                        proofEdge("C","D"),
                        proofText("="),
                        proofEdge("E","F"),
                        proofText("であるから、②より"),
                        proofEdge("U","T"),
                        proofText("∥"),
                        proofInput("blank10"),
                        proofText("、"),
                        proofEdge("U","T"),
                        proofText("="),
                        proofAnswerReference("blank10"),
                        proofText("である。したがって、1組の対辺が平行で、その長さが等しいから、四角形"),
                        proofFace("U","E","F","T"),
                        proofText("は"),
                        proofSelect("theoremAnswer6",[
                            "ひし形",
                            "平行四辺形",
                            "正方形"
                        ]),
                        proofText("であり、"),
                        proofInput("blank12"),
                        proofText("∥"),
                        proofEdge("F","T"),
                        proofText("…③")
                    ]
                },
                {
                    parts: [
                        proofText("①③よりS"),
                        proofInput("blank13"),
                        proofText("∥"),
                        proofInput("blank14"),
                        proofText("となるから、"),
                        proofPoint("U"),
                        proofText("は切断面上にある。同様に、"),
                        proofPoint("C"),
                        proofText("と"),
                        proofPoint("U"),
                        proofText("はどちらも面"),
                        proofFace("C","D","H","G"),
                        proofText("上の点である。したがって、切断面と面"),
                        proofFace("C","D","H","G"),
                        proofText("との交線は"),
                        proofInput("blank15"),
                        proofText("である。よって、切断面は四角形"),
                        proofInput("blank16"),
                        proofText("である。")
                    ]
                },
                {
                    parts: [
                        proofText("次に辺の長さを比べる。"),
                        proofText("△"),
                        proofFace("E","F","S"),
                        proofText("、△"),
                        proofFace("S","B","C"),
                        proofText("、△"),
                        proofFace("C","D","U"),
                        proofText("、△"),
                        proofFace("U","H","E"),
                        proofText("は、直角をはさむ辺がそれぞれ立方体の1辺とその半分である。よって、"),
                        proofSelect("theoremAnswer4", [
                            "3組の辺がそれぞれ等しい",
                            "2組の辺とその間の角がそれぞれ等しい",
                            "1組の辺とその両端の角がそれぞれ等しい"
                        ]),
                        proofText("ことから4つの三角形は合同で、"),
                        proofEdge("E","S"),
                        proofText("=S"),
                        proofInput("blank17"),
                        proofText("="),
                        proofEdge("C","U"),
                        proofText("="),
                        proofInput("blank18"),
                        proofText("である。")
                    ]
                },
                {
                    parts: [
                        proofText("したがって、4辺の長さがすべて等しい四角形は"),
                        proofSelect("theoremAnswer5",[
                            "ひし形",
                            "平行四辺形",
                            "正方形"
                       ]),
                        proofText("であるから、切断面は「"),
                        proofAnswerReference("blank1"),
                        proofText("」である。")
                    ]
                }
            ],
            answers: {
                blank1: ["ひし形", "菱形"],
                theoremAnswer: ["平行な2平面を1つの平面で切ると、その交線は平行"],
                theoremAnswer2: ["平行四辺形"],
                theoremAnswer3: ["平行四辺形"],
                theoremAnswer4: ["2組の辺とその間の角がそれぞれ等しい"],
                theoremAnswer5: ["ひし形"],
                theoremAnswer6: ["平行四辺形"],
                blank2: ["SC", "CS"],
                blank4: ["="],
                blank5: ["SC","CS"],
                blank7: ["="],
                blank8: ["UT","TU"],
                blank10: ["EF","FE"],
                blank12: ["EU","UE"],
                blank13: ["C"],
                blank14: ["EU","UE"],
                blank15: ["CU", "UC"],
                blank16: ["ESCU"],
                blank17: ["C"],
                blank18: ["UE","EU"],
            }
        },
        {
            number: 10,
            status: "ready",
            title: "問題10",
            text: "この立方体を3点L、M、Tを通る平面で切るとき、切断面の形を答えなさい。また、その理由を右の空欄を埋めて説明しなさい。",
            cuttingPoints: ["L", "M", "T"],
            initialPoints: ["O"],
            prediction: {
                label: "切断面の形",
                type: "input",
                id: "blank1",
                placeholder: "形を入力"
            },
            proofLines: [
                {
                    parts: [
                        proofFace("A","C","D"),
                        proofText("と"),
                        proofFace("E","F","G"),
                        proofText("で、"),
                        proofSelect("theoremAnswer", [
                            "中点連結定理",
                            "円周角の定理",
                            "平行四辺形の判定"
                        ]),
                        proofText("より"),
                        proofEdge("L","K"),
                        proofText("∥"),
                        proofEdge("A","C"),
                        proofText("、"),
                        proofEdge("L","K"),
                        proofText("="),
                        proofEdge("A","C"),
                        proofText("/2、"),
                        proofEdge("M","N"),
                        proofText("∥"),
                        proofEdge("E","G"),
                        proofText("、"),
                        proofEdge("M","N"),
                        proofText("="),
                        proofEdge("E","G"),
                        proofText("/2…①")
                    ]
                },
                {
                    parts: [
                        proofEdge("A","C"),
                        proofText("と"),
                        proofEdge("E","G"),
                        proofText("について、"),
                        proofEdge("A","E"),
                        proofInput("blank2"),
                        proofEdge("C","G"),
                        proofText("、"),
                        proofEdge("A","E"),
                        proofText("="),
                        proofEdge("C","G"),
                        proofText("であるから、1組の対辺が平行で、その長さが等しいので、四角形"),
                        proofFace("A","E","G","C"),
                        proofText("は"),
                        proofSelect("theoremAnswer2",[
                            "ひし形",
                            "平行四辺形",
                            "正方形"
                        ]),
                        proofText("である。よって"),
                        proofEdge("A","C"),
                        proofText("∥"),
                        proofEdge("E","G"),
                        proofText("、"),
                        proofEdge("A","C"),
                        proofInput("blank5"),
                        proofEdge("E","G"),
                        proofText("であるから、①よりL"),
                        proofInput("blank6"),
                        proofText("∥"),
                        proofInput("blank7"),
                        proofText("、かつL"),
                        proofAnswerReference("blank6", "＿"),
                        proofText("="),
                        proofAnswerReference("blank7", "＿＿"),
                        proofText("。よって1組の対辺が平行で、その長さが等しいので、四角形"),
                        proofFace("L","K","N","M"),
                        proofText("は平行四辺形で、"),
                        proofPoint("L"),
                        proofText("、"),
                        proofPoint("M"),
                        proofText("、"),
                        proofPoint("K"),
                        proofText("、"),
                        proofPoint("N"),
                        proofText("は同じ平面上にある。")
                    ]
                },
                {
                    parts: [
                        proofEdge("M","F"),
                        proofText("∥"),
                        proofEdge("K","C"),
                        proofText("かつ"),
                        proofEdge("M","F"),
                        proofText("="),
                        proofEdge("K","C"),
                        proofText("だから四角形"),
                        proofFace("M","F","C","K"),
                        proofText("も平行四辺形で、"),
                        proofEdge("K","M"),
                        proofText("∥"),
                        proofEdge("F","C"),
                        proofText("…②")
                    ]
                },
                {
                    parts: [
                        proofFace("F","G","C"),
                        proofText("と"),
                        proofFace("A","D","E"),
                        proofText("で中点連結定理より"),
                        proofEdge("N","T"),
                        proofText("∥"),
                        proofEdge("F","C"),
                        proofText("、"),
                        proofEdge("L","R"),
                        proofText("∥"),
                        proofEdge("D","E"),
                        proofText("…③")
                    ]
                },
                {
                    parts: [
                        proofEdge("C","D"),
                        proofText("∥"),
                        proofEdge("E","F"),
                        proofText("かつ"),
                        proofEdge("C","D"),
                        proofText("="),
                        proofEdge("E","F"),
                        proofText("より、四角形"),
                        proofFace("C","D","E","F"),
                        proofText("は平行四辺形で、"),
                        proofEdge("D","E"),
                        proofText("∥"),
                        proofEdge("F","C"),
                        proofText("…④")
                    ]
                },
                {
                    parts: [
                        proofText("②,③,④より、"),
                        proofEdge("N","T"),
                        proofText("∥L"),
                        proofInput("blank8"),
                        proofText(" ∥ "),
                        proofInput("blank21"),
                    ]
                },
                {
                    parts: [
                        proofText("したがって、"),
                        proofEdge("K","M"),
                        proofText("のある平面"),
                        proofFace("L","K","N","M"),
                        proofText("には、"),
                        proofPoint("N"),
                        proofText("を通る"),
                        proofEdge("N","T"),
                        proofText("と"),
                        proofPoint("L"),
                        proofText("を通る"),
                        proofEdge("L","R"),
                        proofText("も含まれ、"),
                        proofPoint("T"),
                        proofText("、"),
                        proofPoint("R"),
                        proofText("も切断面上にある。隣り合う点を各面上で結ぶと、切り口は六角形LKTNMRである。")
                    ]
                },
                {
                    parts: [
                        proofText("立方体の中心を"),
                        proofPoint("O"),
                        proofText("とすると、Oは立方体の対角線の交点であるから、対角線"),
                        proofEdge("A","G"),
                        proofText("と"),
                        proofEdge("D","F"),
                        proofText("の交点は立方体の中心"),
                        proofPoint("O"),
                        proofText("…⑤")
                    ]
                },
                {
                    parts: [
                        proofText("問題7より、四角形"),
                        proofFace("A","D","G","F"),
                        proofText("は長方形であり、対角線の交点はそれぞれの中点であり、長方形の中心であるから⑤より、対角線"),
                        proofEdge("A","G"),
                        proofText("と"),
                        proofEdge("D","F"),
                        proofText("の中点は点"),
                        proofInput("blank9"),
                        proofText("であり、点"),
                        proofAnswerReference("blank9", "＿"),
                        proofText("は長方形ADGF上にある。")
                    ]
                },
                {
                    parts: [
                        proofText("線分"),
                        proofEdge("L","N"),
                        proofText("は長方形"),
                        proofFace("A","D","G","F"),
                        proofText("の対辺の中点を結んだ線だから、長方形の中心"),
                        proofAnswerReference("blank9", "＿"),
                        proofText("を通る。")
                    ]
                },
                {
                    parts: [
                        proofText("点"),
                        proofPoint("L"),
                        proofText("と"),
                        proofPoint("N"),
                        proofText("は切断面上の点であり、線分"),
                        proofEdge("L","N"),
                        proofText("上に"),
                        proofAnswerReference("blank9", "＿"),
                        proofText("があるから、"),
                        proofAnswerReference("blank9", "＿"),
                        proofText("は切断面上にある。")
                    ]
                },
                {
                    parts: [
                        proofText("また、"),
                        proofAnswerReference("blank9", "＿"),
                        proofText("は線分"),
                        proofEdge("L","N"),
                        proofText("の中点だから、"),
                        proofAnswerEdge("blank9", "O", "L"),
                        proofText("="),
                        proofAnswerEdge("blank9", "O", "N"),
                        proofText("となり、同様にして、"),
                        proofAnswerEdge("blank9", "O", "K"),
                        proofText("="),
                        proofInput("blank10"),
                        proofText("、"),
                        proofAnswerEdge("blank9", "O", "R"),
                        proofText("="),
                        proofInput("blank11"),
                        proofText("…⑥")
                    ]
                },
                {
                    parts: [
                        proofText("六角形LKTNMRの6辺は、"),
                        proofSelect("theoremAnswer3",[
                            "中点連結定理",
                            "円周角の定理",
                            "三平方の定理"
                        ]),
                        proofText("より、それぞれ合同な正方形の対角線の半分であるため、すべて等しい。…⑦")
                    ]
                },
                {
                    parts: [
                        proofText("問題7と同様に、四角形"),
                        proofText(", "),
                        proofFace("A","D","G","F"),
                        proofText(", "),
                        proofFace("A","E","G","C"),
                        proofText(", "),
                        proofFace("C","D","E","F"),
                        proofText("はすべて長方形であり、線分"),
                        proofEdge("L","N"),
                        proofText("、"),
                        proofEdge("R","T"),
                        proofText("、"),
                        proofEdge("K","M"),
                        proofText("はそれぞれの長方形の対辺の中点を結んだ線だから、 L"),
                        proofInput("blank12"),
                        proofText("="),
                        proofEdge("A","F"),
                        proofText("、R"),
                        proofInput("blank13"),
                        proofText("="),
                        proofEdge("A","C"),
                        proofText("、K"),
                        proofInput("blank14"),
                        proofText("="),
                        proofEdge("D","E"),
                        proofText("…⑧")
                    ]
                },
                {
                    parts: [
                        proofText("また、合同な正方形の対角線の長さは等しいから、"),
                        proofEdge("A","F"),
                        proofText("="),
                        proofEdge("A","C"),
                        proofText("="),
                        proofEdge("D","E"),
                        proofText("…⑨")
                    ]
                },
                {
                    parts: [
                        proofText("⑧⑨より"),
                        proofEdge("L","N"),
                        proofText("=R"),
                        proofInput("blank15"),
                        proofText("="),
                        proofInput("blank16"),
                        proofText("だから、⑥より、"),
                        proofAnswerEdge("blank9", "O", "L"),
                        proofText("="),
                        proofAnswerEdge("blank9", "O", "N"),
                        proofText("="),
                        proofAnswerEdge("blank9", "O", "R"),
                        proofText("="),
                        proofAnswerEdge("blank9", "O", "T"),
                        proofText("="),
                        proofAnswerReference("blank9", "＿"),
                        proofInput("blank19"),
                        proofText("="),
                        proofAnswerEdge("blank9", "O", "M")
                    ]
                },
                {
                    parts: [
                        proofText("また、これらは合同な正方形の対角線の半分であるから、⑦より、六角形LKTNMRの各辺とも長さが等しい。")
                    ]
                },
                {
                    parts: [
                        proofText("よって、"),
                        proofAnswerReference("blank9", "＿"),
                        proofText("と、隣り合う2頂点の3点を結ぶと"),
                        proofSelect("theoremAnswer4",[
                            "直角三角形",
                            "二等辺三角形",
                            "正三角形"
                        ]),
                        proofText("となり、六角形の内角の角度はすべて"),
                        proofInput("blank20"),
                        proofText("となる。")
                    ]
                },
                {
                    parts: [
                        proofText("したがって、6本の辺の長さがすべて等しく、6つの角もすべて等しいので、切断面は「"),
                        proofAnswerReference("blank1"),
                        proofText("」である。")
                    ]
                }
            ],
            answers: {
                blank1: ["正六角形"],
                theoremAnswer: ["中点連結定理"],
                blank2: ["∥"],
                blank5: ["="],
                theoremAnswer2: ["平行四辺形"], 
                blank6: ["K"],
                blank7: ["MN", "NM"],
                blank8: ["R"],
                blank21:["KM","MK"],
                blank9: ["O"],
                blank10:["OM","MO"],
                blank11:["OT","TO"],
                theoremAnswer3:["中点連結定理"],
                blank12:["N"],
                blank13:["T"],
                blank14:["M"],
                blank15:["T"],
                blank16:["KM","MK"],
                blank19:["K"],
                theoremAnswer4:["正三角形"],
                blank20:["120°","120度"]
            }
        }
    ]
};
