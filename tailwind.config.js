const plugin = require('tailwindcss/plugin')
/** @type {import('tailwindcss').Config} */
module.exports = {
    future: {
        // hover: 只在有滑鼠的裝置生效(包進 @media (hover: hover) and (pointer: fine)),
        // 手機點完不留懸停殘影(決策 23vsz-1 第 3 點,票 31vsz)
        hoverOnlyWhenSupported: true,
    },
    content: [
        "./src/**/*.{js,jsx,ts,tsx}",
    ],
    theme: {
        extend: {
            backgroundImage: {
                'gradient-radial': 'radial-gradient(var(--tw-gradient-stops))',
            },
            // 作品集 demo 的亮點框從下方滑出(決策 31ve4-1 第 16 點,src/Pages/Demo/FlowDemo/StepPanel.jsx)
            keyframes: {
                'demo-rise': {
                    from: {opacity: '0', transform: 'translateY(16px)'},
                    to: {opacity: '1', transform: 'translateY(0)'},
                },
            },
            animation: {
                'demo-rise': 'demo-rise 250ms ease-out',
            },
        },
    },
    plugins: [
        plugin(function ({addComponents}) {
            addComponents({
                '.no-scrollbar': {
                    '-ms-overflow-style': 'none',
                    'scrollbar-width': 'none',
                    '&::-webkit-scrollbar': {
                        display: 'none'
                    }
                }
            })
        })
    ],
}