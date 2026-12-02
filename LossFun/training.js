// Full-batch gradient descent. Each snapshot uses the same parameters for both plots.
(() => {
    const samples = [[-2,-1.4],[-1.5,-1.1],[-1,-0.4],[-0.5,-0.3],[0,0.3],[0.5,1],[1,1.2],[1.5,2],[2,2.3]];
    const [sampleX, target] = samples[samples.length - 1];
    const slider = document.getElementById('trainingStep');
    const play = document.getElementById('playTraining');
    const history = [];
    let w = -0.6;
    let b = 1.5;
    for (let step = 0; step <= Number(slider.max); step++) {
        let loss = 0, dw = 0, db = 0;
        for (const [x, y] of samples) {
            const error = w * x + b - y;
            loss += error ** 2 / samples.length;
            dw += 2 * error * x / samples.length;
            db += 2 * error / samples.length;
        }
        history.push({w, b, loss});
        w -= 0.08 * dw;
        b -= 0.08 * db;
    }

    function chart(id, xTicks, yTicks, xLabel, yLabel) {
        const ctx = document.getElementById(id).getContext('2d');
        const scale = (v, ticks) => (v - ticks[0]) / (ticks[ticks.length - 1] - ticks[0]);
        const X = x => 48 + 526 * scale(x, xTicks);
        const Y = y => 250 - 213 * scale(y, yTicks);
        function line(points, color, dashed = false) {
            ctx.beginPath();
            ctx.strokeStyle = color;
            ctx.lineWidth = 3;
            ctx.setLineDash(dashed ? [7,5] : []);
            points.forEach(([x,y], i) => i ? ctx.lineTo(X(x),Y(y)) : ctx.moveTo(X(x),Y(y)));
            ctx.stroke();
            ctx.setLineDash([]);
        }
        function dot(x, y, color) {
            ctx.fillStyle = color;
            ctx.beginPath();
            ctx.arc(X(x), Y(y), 5, 0, 2 * Math.PI);
            ctx.fill();
        }
        ctx.clearRect(0,0,600,300);
        ctx.fillStyle = '#dce6fa';
        ctx.font = '18px sans-serif';
        ctx.textAlign = 'center';
        for (const x of xTicks) {
            line([[x,yTicks[0]],[x,yTicks[yTicks.length-1]]], '#293753');
            ctx.fillText(x, X(x), 272);
        }
        for (const y of yTicks) {
            line([[xTicks[0],y],[xTicks[xTicks.length-1],y]], y === 0 ? '#73849c' : '#293753');
            ctx.fillText(y, 24, Y(y)+5);
        }
        ctx.fillText(xLabel, 310, 294);
        ctx.fillText(yLabel, 55, 23);
        return {line, dot};
    }

    let timer = null;
    function draw() {
        const step = Number(slider.value);
        const model = history[step];
        const fit = chart('fitPlot', [-2,-1,0,1,2], [-2,-1,0,1,2,3], '輸入 x', '輸出 y');
        fit.line([-2,2].map(x => [x,model.w*x+model.b]), '#22d3ee');
        samples.forEach(([x,y]) => fit.dot(x,y,'#f472b6'));
        const prediction = model.w * sampleX + model.b;
        const lossAt = yHat => LOSS_FUNCTIONS.mse.func(target, yHat);
        const loss = lossAt(prediction);
        const gradient = 2 * (prediction - target);
        const gold = '#fbbf24';
        fit.line([[sampleX,target],[sampleX,prediction]], gold, true);
        fit.dot(sampleX,target,gold);
        fit.dot(sampleX,prediction,'#22d3ee');

        const curve = chart('sampleLossPlot',[0,1,2,3,4],[0,2,4,6], '預測值 ŷ', '損失 L');
        const points = Array.from({length: 101}, (_, i) => {
            const yHat = i / 25;
            return [yHat, lossAt(yHat)];
        });
        curve.line(points, '#f472b6');
        const tangent = [Math.max(0,prediction-0.45), Math.min(4,prediction+0.45)];
        curve.line(tangent.map(x => [x,loss + gradient * (x-prediction)]), gold, true);
        curve.dot(prediction,loss,gold);
        document.getElementById('stepNumber').textContent = step + ' / ' + slider.max;
        document.getElementById('trainingReadout').textContent =
            'w = ' + model.w.toFixed(3) + '　 b = ' + model.b.toFixed(3) +
            '　 整體 MSE = ' + model.loss.toFixed(4) + '　 金點 ŷ = ' + prediction.toFixed(3) +
            '　 單筆損失 = ' + loss.toFixed(4) + '　 切線斜率 ∂L/∂ŷ = ' + gradient.toFixed(3);
    }
    function pause() {
        clearInterval(timer);
        timer = null;
        play.textContent = '播放訓練';
    }
    slider.oninput = () => { pause(); draw(); };
    play.onclick = () => {
        if (timer !== null) { pause(); return; }
        if (slider.value === slider.max) slider.value = 0;
        draw();
        play.textContent = '暫停';
        timer = setInterval(() => {
            slider.stepUp();
            draw();
            if (slider.value === slider.max) pause();
        }, 220);
    };
    draw();
})();
