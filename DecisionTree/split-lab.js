(() => {
    const byId = id => document.getElementById(id);
    const samples = ['A', 'A', 'A', 'A', 'B', 'A', 'B', 'B'].map((label, index) => ({ length: index + 1, label }));
    const training = byId('splitTraining');
    const slider = byId('splitCut');
    const reveal = byId('splitReveal');
    const openBranch = byId('splitOpenBranch');
    const feedback = byId('splitFeedback');
    const prediction = byId('splitPrediction');
    const newSample = byId('splitNewSample');
    const result = byId('splitResult');
    const question = byId('splitQuestion');
    const yes = byId('splitYes');
    const no = byId('splitNo');
    const steps = ['splitStepRoot', 'splitStepBranch', 'splitStepPredict'].map(byId);
    const nodes = ['splitRootNode', 'splitBranchNode', 'splitLeafA', 'splitLeafMixed', 'splitLeafB'].map(byId);
    const [rootNode, branchNode, leftLeaf, mixedLeaf, rightLeaf] = nodes;
    const format = value => value.toFixed(3);
    let candidates;
    let rootSplit;
    let branchSplit;
    let phase;
    let atBranch;

    function markStep(index) {
        steps.forEach((step, i) => {
            if (i === index) step.setAttribute('aria-current', 'step');
            else step.removeAttribute('aria-current');
        });
    }

    function markPath(...path) {
        nodes.forEach(node => node.classList.toggle('split-path', path.includes(node)));
    }

    function countLabels(group) {
        const a = group.filter(sample => sample.label === 'A').length;
        return `A ${a}、B ${group.length - a}`;
    }

    function evaluate(group, index) {
        const left = group.slice(0, index);
        const right = group.slice(index);
        const leftGini = giniImpurity(left);
        const rightGini = giniImpurity(right);
        return {
            index, left, right, leftGini, rightGini, total: group.length,
            threshold: (left.at(-1).length + right[0].length) / 2,
            score: (left.length * leftGini + right.length * rightGini) / group.length
        };
    }

    function updateCut() {
        const cut = candidates[Number(slider.value) - 1];
        slider.setAttribute('aria-valuetext', `${cut.threshold} 公分`);
        byId('splitCutValue').value = `${cut.threshold} 公分`;
        byId('splitPlot').style.setProperty('--cut', `${100 * cut.index / cut.total}%`);
        byId('splitLeftCount').textContent = `${countLabels(cut.left)} · ${cut.left.length} 筆`;
        byId('splitRightCount').textContent = `${countLabels(cut.right)} · ${cut.right.length} 筆`;
        byId('splitScore').value = format(cut.score);
        byId('splitWeight').textContent =
            `左組 ${cut.left.length}/${cut.total} × ${format(cut.leftGini)} ＋ 右組 ${cut.right.length}/${cut.total} × ${format(cut.rightGini)}`;
    }

    function showTraining(group, initialCut, title) {
        candidates = group.slice(1).map((_, i) => evaluate(group, i + 1));
        byId('splitTaskTitle').textContent = title;
        const points = group.map(sample => {
            const item = document.createElement('li');
            const label = document.createElement('strong');
            label.textContent = sample.label;
            label.className = sample.label === 'A' ? 'split-sample-a' : 'split-sample-b';
            const length = document.createElement('span');
            length.textContent = sample.length;
            item.append(label, length);
            return item;
        });
        byId('splitSamples').replaceChildren(...points);
        slider.max = candidates.length;
        slider.value = initialCut;
        slider.disabled = false;
        reveal.hidden = false;
        training.hidden = false;
        updateCut();
    }

    function rule(split) {
        return `葉片長度 ≤ ${split.threshold} 公分？`;
    }

    function resetPrediction() {
        atBranch = false;
        question.hidden = false;
        result.hidden = true;
        byId('splitQuestionText').textContent = rule(rootSplit);
        markPath(rootNode);
    }

    function reset() {
        phase = 'root';
        rootSplit = branchSplit = null;
        markStep(0);
        markPath(rootNode);
        byId('splitRootRule').textContent = '根節點';
        byId('splitBranchRule').textContent = '右枝';
        byId('splitRootFork').hidden = byId('splitBranchFork').hidden = byId('splitTreeNote').hidden = true;
        openBranch.hidden = false;
        prediction.hidden = true;
        feedback.textContent = '先拖曳切分點，比較第 4 個點後和第 6 個點後的切法。';
        showTraining(samples, 6, '根節點的樣本');
    }

    function revealSplit() {
        const chosen = candidates[Number(slider.value) - 1];
        const best = candidates.reduce((lowest, cut) => cut.score < lowest.score ? cut : lowest);
        slider.value = best.index;
        updateCut();
        slider.disabled = true;
        reveal.hidden = true;
        const comparison = chosen.index === best.index
            ? `你選到這個節點最純的切法，加權 Gini 是 ${format(best.score)}。`
            : `你選的切法是 ${format(chosen.score)}。決策樹選 ${best.threshold} 公分，讓加權 Gini 降到 ${format(best.score)}。`;

        if (phase === 'root') {
            phase = 'rootDone';
            rootSplit = best;
            byId('splitRootRule').textContent = rule(best);
            byId('splitRootFork').hidden = false;
            feedback.textContent = `${comparison}左組只有 A，右組還有兩類。打開右枝，看看怎麼再分。`;
            openBranch.focus();
        } else {
            phase = 'predict';
            branchSplit = best;
            byId('splitBranchRule').textContent = rule(best);
            byId('splitBranchFork').hidden = byId('splitTreeNote').hidden = false;
            markStep(2);
            training.hidden = true;
            prediction.hidden = false;
            newSample.value = '7.2';
            resetPrediction();
            feedback.textContent = `${comparison}現在用建好的樹判斷一片新葉。`;
            newSample.focus();
        }
    }

    function answer(goLeft) {
        const sample = Number(newSample.value);
        const split = atBranch ? branchSplit : rootSplit;
        if (goLeft !== (sample <= split.threshold)) {
            feedback.textContent = `再比較一次：${sample} 公分是否小於或等於 ${split.threshold} 公分？`;
            return;
        }
        if (!atBranch && !goLeft) {
            atBranch = true;
            markPath(rootNode, branchNode);
            byId('splitQuestionText').textContent = rule(branchSplit);
            feedback.textContent = `${sample} 公分通過右枝，接著回答下一個問題。`;
            yes.focus();
            return;
        }

        const leaf = atBranch ? (goLeft ? mixedLeaf : rightLeaf) : leftLeaf;
        const classification = leaf === rightLeaf ? 'B' : 'A';
        const note = leaf === mixedLeaf ? '葉節點的 A、B 各一筆，依本例規則選 A。' : `葉節點的訓練樣本都屬於 ${classification} 類。`;
        if (atBranch) markPath(rootNode, branchNode, leaf);
        else markPath(rootNode, leaf);
        result.textContent = `預測 ${classification} 類。${note}`;
        result.hidden = false;
        feedback.textContent = '';
        question.hidden = true;
        result.focus();
    }

    slider.addEventListener('input', updateCut);
    reveal.addEventListener('click', revealSplit);
    openBranch.addEventListener('click', () => {
        phase = 'branch';
        markStep(1);
        markPath(branchNode);
        openBranch.hidden = true;
        feedback.textContent = '現在只用進到右枝的 4 筆資料，重新比較切分點。';
        showTraining(rootSplit.right, 1, '右枝的樣本');
        slider.focus();
    });
    newSample.addEventListener('change', () => {
        resetPrediction();
        feedback.textContent = '從根節點開始回答。';
    });
    yes.addEventListener('click', () => answer(true));
    no.addEventListener('click', () => answer(false));
    byId('splitReset').addEventListener('click', () => {
        reset();
        slider.focus();
    });

    reset();
})();
