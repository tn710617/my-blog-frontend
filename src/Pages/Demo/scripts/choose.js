// 內容只照劇本、不自己發明;標「需 Hn」的句子都已定補進文章,所以每一句都演(決策 31ve4-1 第 7、9 點)。
export const chooseScript = {
    id: "choose",
    nameId: "demo.choose.name",
    articlePostIds: {"zh-TW": 421, en: 422},
    nodes: {
        host: "demo.choose.node.host",
        phones: "demo.choose.node.phones",
        admin: "demo.choose.node.admin",
        queue: "demo.choose.node.queue",
        server: "demo.choose.node.server",
        db: "demo.choose.node.db",
        ws: "demo.choose.node.ws",
    },
    scenarios: [
        {
            id: "grab",
            nameId: "demo.choose.scenario.grab.name",
            taglineId: "demo.choose.scenario.grab.tagline",
            nodes: ["host", "phones", "ws", "server", "queue", "db"],
            steps: [
                {
                    id: "1-1",
                    route: ["host", "server", "ws", "phones"],
                    marks: {phones: {labelId: "demo.choose.mark.whole_room"}},
                    textId: "demo.choose.step.1-1.text",
                    highlightId: "demo.choose.step.1-1.highlight",
                },
                {
                    id: "1-2",
                    route: ["phones"],
                    marks: {phones: {labelId: "demo.choose.mark.tapping", pulse: true}},
                    textId: "demo.choose.step.1-2.text",
                },
                {
                    id: "1-3",
                    route: ["phones", "queue"],
                    marks: {server: {labelId: "demo.choose.mark.bypassed"}},
                    textId: "demo.choose.step.1-3.text",
                    highlightId: "demo.choose.step.1-3.highlight",
                },
                {
                    id: "1-4",
                    route: ["queue", "server", "db"],
                    textId: "demo.choose.step.1-4.text",
                    highlightId: "demo.choose.step.1-4.highlight",
                },
                {
                    id: "1-5",
                    route: ["server", "ws", "phones"],
                    marks: {phones: {labelId: "demo.choose.mark.only_that_person"}},
                    textId: "demo.choose.step.1-5.text",
                    highlightId: "demo.choose.step.1-5.highlight",
                },
                {
                    id: "1-5b",
                    route: ["phones", "server"],
                    textId: "demo.choose.step.1-5b.text",
                },
                {
                    id: "1-6",
                    route: ["server", "ws", "phones"],
                    marks: {
                        phones: {labelId: "demo.choose.mark.whole_room"},
                        queue: {labelId: "demo.choose.mark.emptied"},
                    },
                    textId: "demo.choose.step.1-6.text",
                    highlightId: "demo.choose.step.1-6.highlight",
                },
            ],
        },
        {
            id: "import",
            nameId: "demo.choose.scenario.import.name",
            nodes: ["admin", "server", "queue", "db"],
            steps: [
                {
                    id: "2-1",
                    route: ["admin", "server"],
                    textId: "demo.choose.step.2-1.text",
                },
                {
                    id: "2-2",
                    route: ["server", "admin"],
                    marks: {admin: {labelId: "demo.choose.mark.import_locked"}},
                    textId: "demo.choose.step.2-2.text",
                    highlightId: "demo.choose.step.2-2.highlight",
                },
                {
                    id: "2-3",
                    route: ["queue", "server", "db"],
                    marks: {
                        admin: {labelId: "demo.choose.mark.import_locked"},
                        db: {labelId: "demo.choose.mark.batches", pulse: true},
                    },
                    textId: "demo.choose.step.2-3.text",
                },
                {
                    id: "2-4",
                    route: ["server", "admin"],
                    marks: {admin: {labelId: "demo.choose.mark.unlocked"}},
                    textId: "demo.choose.step.2-4.text",
                },
            ],
        },
    ],
}
