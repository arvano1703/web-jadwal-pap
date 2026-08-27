"use client";

import React, { useState, useEffect, useCallback, useRef } from 'react';

// ==========================================
// 1. KONFIGURASI API SERVER GOOGLE APPS SCRIPT
// ==========================================
const API_URL = "/api/google";

// ==========================================
// KONSTANTA
// ==========================================
const days = ['Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat'];
const timeSlots = [
    { jam: '1', waktu: '07.30-08.20', isBreak: false },
    { jam: '2', waktu: '08.20-09.10', isBreak: false },
    { jam: '3', waktu: '09.10-10.00', isBreak: false },
    { jam: '4', waktu: '10.00-10.50', isBreak: false },
    { jam: '5', waktu: '10.50-11.40', isBreak: false },
    { jam: 'ISOMA', waktu: '11.40-12.40', isBreak: true },
    { jam: '6', waktu: '12.40-13.30', isBreak: false },
    { jam: '7', waktu: '13.30-14.20', isBreak: false },
    { jam: '8', waktu: '14.20-15.10', isBreak: false },
    { jam: '9', waktu: '15.10-16.00', isBreak: false },
    { jam: '10', waktu: '16.00-16.50', isBreak: false },
    { jam: '11', waktu: '16.50-17.40', isBreak: false },
];
const classesList = ['Kelas A', 'Kelas B', 'Kelas C', 'Kelas D'];

export default function ScheduleGenerator() {
    // ==========================================
    // GLOBAL STATES
    // ==========================================
    const [scheduleData, setScheduleData] = useState([]);
    const [masterDosen, setMasterDosen] = useState([]);
    const [masterRuang, setMasterRuang] = useState([]);
    const [masterMatkul, setMasterMatkul] = useState([]);

    // UI States
    const [loading, setLoading] = useState(false);
    const [loadingText, setLoadingText] = useState("Menyinkronkan data dengan server...");
    const [serverStatus, setServerStatus] = useState(false);
    const [sidebarOpen, setSidebarOpen] = useState(false);
    const [activeSidebarTab, setActiveSidebarTab] = useState('dosen');
    const [sidebarLoading, setSidebarLoading] = useState(false);
    
    // Custom Dialog State (Menggantikan alert & confirm)
    const [dialogConfig, setDialogConfig] = useState({
        isOpen: false,
        type: 'alert',
        message: '',
        onConfirm: null,
        onCancel: null
    });
    
    // Conflict Modal States
    const [conflictModalOpen, setConflictModalOpen] = useState(false);
    const [conflictData, setConflictData] = useState([]);

    // Config States
    const [configSem1, setConfigSem1] = useState('SEMESTER 1');
    const [configSem2, setConfigSem2] = useState('SEMESTER 3');
    const semesters = [configSem1, configSem2];

    // Form Input States
    const [inputSem, setInputSem] = useState('SEMESTER 1');
    const [inputKelas, setInputKelas] = useState('Kelas A');
    const [inputHari, setInputHari] = useState('Senin');
    const [inputJam, setInputJam] = useState('1');
    const [inputDurasi, setInputDurasi] = useState(2);
    const [inputMK, setInputMK] = useState('');
    const [inputDosen, setInputDosen] = useState('');
    const [inputRuang, setInputRuang] = useState('');
    
    const [liveWarning, setLiveWarning] = useState("");
    const [isFullscreen, setIsFullscreen] = useState(false);
    const tableWrapperRef = useRef(null);

    // Sidebar Input States
    const [newDosen, setNewDosen] = useState("");
    const [newRuang, setNewRuang] = useState("");
    const [newMatkul, setNewMatkul] = useState("");

    // Helper functions for Custom Dialog
    const showAlert = (message) => {
        setDialogConfig({ isOpen: true, type: 'alert', message, onConfirm: () => setDialogConfig(prev => ({...prev, isOpen: false})) });
    };

    const showConfirm = (message, onConfirmCallback) => {
        setDialogConfig({
            isOpen: true,
            type: 'confirm',
            message,
            onConfirm: () => {
                setDialogConfig(prev => ({...prev, isOpen: false}));
                if (onConfirmCallback) onConfirmCallback();
            },
            onCancel: () => setDialogConfig(prev => ({...prev, isOpen: false}))
        });
    };

    // ==========================================
    // INITIAL DATA FETCH
    // ==========================================
    useEffect(() => {
        if (!inputSem || !semesters.includes(inputSem)) {
            setInputSem(configSem1);
        }
    }, [configSem1, configSem2, inputSem, semesters]);

    useEffect(() => {
        fetchAllDataFromServer();
        
        // Mencegah inspect element (Optional security measure)
        const handleKeyDown = (event) => {
            if (event.keyCode === 123 || (event.ctrlKey && event.shiftKey && (event.keyCode === 73 || event.keyCode === 74)) || (event.ctrlKey && event.keyCode === 85)) {
                event.preventDefault(); return false;
            }
        };
        const handleContextMenu = (e) => e.preventDefault();
        
        document.addEventListener('keydown', handleKeyDown);
        document.addEventListener('contextmenu', handleContextMenu);
        
        return () => {
            document.removeEventListener('keydown', handleKeyDown);
            document.removeEventListener('contextmenu', handleContextMenu);
        }
    }, []);

    const fetchAllDataFromServer = async () => {
        if(API_URL.includes("ISI_URL")) {
            showAlert("PENTING: Anda belum memasukkan API_URL dari Google Apps Script.");
            setServerStatus(false); 
            return;
        }

        try {
            setLoadingText("Menarik Jadwal & Master Data dari Server...");
            setLoading(true);
            const response = await fetch(API_URL, {
                method: 'POST', 
                body: JSON.stringify({ action: "getAllData" }), 
                headers: { 'Content-Type': 'text/plain' }
            });
            const result = await response.json();
            
            if(result.status === "success") {
                const parsedSchedules = result.schedules.map(s => ({
                    ...s,
                    id: String(s.id),
                    jam: String(s.jam),
                    durasi: parseInt(s.durasi) || 1,
                    semester: s.semester ? String(s.semester) : "",
                    kelas: s.kelas ? String(s.kelas) : "",
                    hari: s.hari ? String(s.hari) : "",
                    mk: (s.mk || s['mata kuliah'] || s.matkul || "").toString(),
                    dosen: s.dosen ? String(s.dosen) : "",
                    ruang: s.ruang ? String(s.ruang) : ""
                }));

                setScheduleData(parsedSchedules);
                setMasterDosen(result.dosen || []);
                setMasterRuang(result.ruang || []);
                setMasterMatkul(result.matkul || []);
                setServerStatus(true);
            } else {
                setServerStatus(false);
            }
        } catch(e) {
            console.error(e);
            setServerStatus(false);
        } finally {
            setLoading(false);
        }
    };

    // ==========================================
    // SIDEBAR MASTER DATA ACTIONS
    // ==========================================
    const openSidebarFor = (tabName) => {
        setActiveSidebarTab(tabName);
        setSidebarOpen(true);
    };

    const handleAddMaster = async (e, type) => {
        e.preventDefault();
        let val = "";
        let idObj = Date.now().toString();

        if (type === 'dosen') { val = newDosen.trim().toUpperCase(); }
        else if (type === 'ruang') { val = newRuang.trim().toUpperCase(); }
        else if (type === 'matkul') { val = newMatkul.trim().toUpperCase(); }

        if (!val) return;
        const newData = { id: idObj, nama: val };

        // Optimistic UI Update
        if(type === 'dosen') { setMasterDosen(prev => [...prev, newData]); setNewDosen(""); }
        else if(type === 'ruang') { setMasterRuang(prev => [...prev, newData]); setNewRuang(""); }
        else if(type === 'matkul') { setMasterMatkul(prev => [...prev, newData]); setNewMatkul(""); }

        try {
            setSidebarLoading(true);
            await fetch(API_URL, {
                method: 'POST', 
                body: JSON.stringify({ action: "addMaster", type: type, payload: newData }), 
                headers: { 'Content-Type': 'text/plain' }
            });
        } catch(e) { 
            console.error("Gagal menyimpan ke server"); 
        } finally {
            setSidebarLoading(false);
        }
    };

    const handleDeleteMaster = (id, type) => {
        showConfirm("Hapus data master ini?", async () => {
            // Optimistic Delete
            if(type === 'dosen') setMasterDosen(prev => prev.filter(d => String(d.id) !== String(id)));
            else if(type === 'ruang') setMasterRuang(prev => prev.filter(r => String(r.id) !== String(id)));
            else if(type === 'matkul') setMasterMatkul(prev => prev.filter(m => String(m.id) !== String(id)));

            try {
                setSidebarLoading(true);
                await fetch(API_URL, {
                    method: 'POST', 
                    body: JSON.stringify({ action: "deleteMaster", type: type, id: id }), 
                    headers: { 'Content-Type': 'text/plain' }
                });
            } catch(e) { 
                console.error("Gagal menghapus dari server"); 
            } finally {
                setSidebarLoading(false);
            }
        });
    };

    // ==========================================
    // CONFLICT LOGIC (LIVE & GLOBAL)
    // ==========================================
    const checkLiveConflict = useCallback(() => {
        if (inputJam === 'ISOMA') { 
            setLiveWarning(""); 
            return; 
        }

        const availableSlots = timeSlots.filter(t => !t.isBreak).map(t => String(t.jam));
        const newStartIndex = availableSlots.indexOf(String(inputJam));
        if (newStartIndex === -1) return;
        const newEndIndex = newStartIndex + inputDurasi - 1;

        let conflictMessages = [];
        const newDosenList = inputDosen.split(/[,/&]+/).map(d => d.trim().toUpperCase()).filter(d => d);
        const mkInput = inputMK.trim().toUpperCase();
        const ruangInput = inputRuang.trim().toUpperCase();

        for (let s of scheduleData) {
            if (s.hari === inputHari) {
                const existStartIndex = availableSlots.indexOf(String(s.jam));
                const existEndIndex = existStartIndex + s.durasi - 1;
                
                if (newStartIndex <= existEndIndex && existStartIndex <= newEndIndex) {
                    if (s.semester === inputSem && s.kelas === inputKelas) {
                        conflictMessages.push(`Kelas sudah terisi jadwal (${s.mk})`);
                    } else {
                        const isKelasGabungan = (s.mk === mkInput && s.dosen === inputDosen.trim().toUpperCase() && s.ruang === ruangInput);
                        if (!isKelasGabungan) {
                            const existDosenList = s.dosen.split(/[,/&]+/).map(d => d.trim().toUpperCase());
                            const dosenBentrok = newDosenList.filter(d => existDosenList.includes(d) && d !== "");
                            if (dosenBentrok.length > 0) {
                                conflictMessages.push(`Dosen ${dosenBentrok.join(', ')} sudah mengajar di ${s.semester} ${s.kelas}`);
                            }
                            if (s.ruang === ruangInput && ruangInput !== "") {
                                conflictMessages.push(`Ruang ${s.ruang} sudah terpakai di ${s.semester} ${s.kelas}`);
                            }
                        }
                    }
                }
            }
        }

        if (conflictMessages.length > 0) {
            setLiveWarning(`⚠️ PERINGATAN BENTROK:\n• ${conflictMessages.join('\n• ')}`);
        } else {
            setLiveWarning("");
        }
    }, [inputSem, inputKelas, inputHari, inputJam, inputDurasi, inputMK, inputDosen, inputRuang, scheduleData]);

    useEffect(() => {
        checkLiveConflict();
    }, [checkLiveConflict]);

    const handleAnalyzeConflicts = () => {
        const availableSlots = timeSlots.filter(t => !t.isBreak).map(t => String(t.jam));
        let conflicts = [];
        let uniqueMessages = new Set(); 

        for (let i = 0; i < scheduleData.length; i++) {
            for (let j = i + 1; j < scheduleData.length; j++) {
                let s1 = scheduleData[i];
                let s2 = scheduleData[j];

                if (s1.hari === s2.hari) {
                    const start1 = availableSlots.indexOf(String(s1.jam));
                    const end1 = start1 + s1.durasi - 1;
                    const start2 = availableSlots.indexOf(String(s2.jam));
                    const end2 = start2 + s2.durasi - 1;

                    if (start1 <= end2 && start2 <= end1) {
                        const isKelasGabungan = (s1.mk === s2.mk && s1.ruang === s2.ruang && s1.dosen === s2.dosen);
                        
                        if (!isKelasGabungan) {
                            if (s1.ruang === s2.ruang && s1.ruang.trim() !== "") {
                                const pesanBentrok = `Ruang ${s1.ruang} terpakai bersamaan oleh ${s1.semester} ${s1.kelas} (${s1.mk}) dan ${s2.semester} ${s2.kelas} (${s2.mk}) pada hari ${s1.hari}.`;
                                if (!uniqueMessages.has(pesanBentrok)) {
                                    uniqueMessages.add(pesanBentrok);
                                    conflicts.push({ type: "BENTROK RUANG", msg: pesanBentrok });
                                }
                            }
                        }
                    }
                }
            }
        }
        setConflictData(conflicts);
        setConflictModalOpen(true);
    };

    // ==========================================
    // SCHEDULE ACTIONS (ADD & DELETE)
    // ==========================================
    const executeAddSchedule = async (newSchedule, hardOverlaps) => {
        try {
            setLoadingText("Menyimpan ke Server Cloud...");
            setLoading(true);
            
            let updatedScheduleList = [...scheduleData];

            if (hardOverlaps.length > 0) {
                for(let h_id of hardOverlaps) {
                    await fetch(API_URL, {
                        method: 'POST', body: JSON.stringify({ action: "deleteSchedule", id: h_id }), headers: { 'Content-Type': 'text/plain' }
                    });
                }
                updatedScheduleList = updatedScheduleList.filter(s => !hardOverlaps.includes(s.id));
            }

            const response = await fetch(API_URL, {
                method: 'POST', body: JSON.stringify({ action: "addSchedule", payload: newSchedule }), headers: { 'Content-Type': 'text/plain' }
            });
            
            const result = await response.json();
            if(result.status === "success") {
                setScheduleData([...updatedScheduleList, newSchedule]);
                setInputMK('');
                setInputDosen('');
                setInputRuang('');
            }
        } catch (e) { 
            showAlert("Gagal menyimpan data ke Server Google."); 
        } finally { 
            setLoading(false); 
        }
    };

    const handleAddSchedule = (e) => {
        e.preventDefault();
        
        const newSchedule = {
            id: Date.now().toString(),
            semester: inputSem,
            kelas: inputKelas,
            hari: inputHari,
            jam: inputJam,
            durasi: parseInt(inputDurasi),
            mk: inputMK.toUpperCase(),
            dosen: inputDosen.toUpperCase(),
            ruang: inputRuang.toUpperCase()
        };

        if(newSchedule.jam === 'ISOMA'){
            showAlert("Tidak bisa input jadwal di jam ISOMA."); 
            return;
        }

        const availableSlots = timeSlots.filter(t => !t.isBreak).map(t => String(t.jam));
        const newStartIndex = availableSlots.indexOf(String(newSchedule.jam));
        const newEndIndex = newStartIndex + newSchedule.durasi - 1;

        let hardOverlaps = []; 
        let conflictMessages = [];
        const newDosenList = newSchedule.dosen.split(/[,/&]+/).map(d => d.trim().toUpperCase());

        for (let s of scheduleData) {
            if (s.hari === newSchedule.hari) {
                const existStartIndex = availableSlots.indexOf(String(s.jam));
                const existEndIndex = existStartIndex + s.durasi - 1;

                if (newStartIndex <= existEndIndex && existStartIndex <= newEndIndex) {
                    if (s.semester === newSchedule.semester && s.kelas === newSchedule.kelas) {
                        conflictMessages.push(`- BENTROK JADWAL KELAS: ${s.semester} ${s.kelas} sudah ada jadwal (${s.mk}). (Akan Ditimpa)`);
                        hardOverlaps.push(s.id);
                    } else {
                        const isKelasGabungan = (s.mk === newSchedule.mk && s.dosen === newSchedule.dosen && s.ruang === newSchedule.ruang);
                        if (!isKelasGabungan) {
                            const existDosenList = s.dosen.split(/[,/&]+/).map(d => d.trim().toUpperCase());
                            const dosenBentrok = newDosenList.filter(d => existDosenList.includes(d) && d !== "");
                            if (dosenBentrok.length > 0) conflictMessages.push(`- BENTROK DOSEN: [${dosenBentrok.join(', ')}] sudah mengajar di ${s.semester} ${s.kelas} (${s.mk}).`);
                            if (s.ruang === newSchedule.ruang && newSchedule.ruang.trim() !== "") conflictMessages.push(`- BENTROK RUANG: Ruangan ${s.ruang} sudah dipakai oleh ${s.semester} ${s.kelas} (${s.mk}).`);
                        }
                    }
                }
            }
        }

        if (conflictMessages.length > 0) {
            let msg = "PERINGATAN! Ditemukan potensi jadwal bentrok:\n\n" + conflictMessages.join("\n") + "\n\n";
            if (hardOverlaps.length > 0) msg += "Klik Konfirmasi untuk TETAP MEMASUKKAN dan secara otomatis MENGHAPUS jadwal lama di kelas yang sama.";
            else msg += "Klik Konfirmasi untuk TETAP MEMASUKKAN jadwal ini (Sistem mengizinkan adanya Team Teaching).";
            
            showConfirm(msg, () => executeAddSchedule(newSchedule, hardOverlaps));
        } else {
            executeAddSchedule(newSchedule, hardOverlaps);
        }
    };

    const handleDeleteSchedule = (id) => {
        const sched = scheduleData.find(s => String(s.id) === String(id));
        if (!sched) return;
        
        showConfirm(`Hapus jadwal dari database server:\n${sched.mk}\nKelas: ${sched.kelas}\nHari: ${sched.hari}, Jam ke-${sched.jam}?`, async () => {
            try {
                setLoadingText("Menghapus data di Server...");
                setLoading(true);
                const response = await fetch(API_URL, {
                    method: 'POST', body: JSON.stringify({ action: "deleteSchedule", id: id }), headers: { 'Content-Type': 'text/plain' }
                });
                const result = await response.json();
                if(result.status === "success") {
                    setScheduleData(prev => prev.filter(s => String(s.id) !== String(id)));
                }
            } catch(e) { 
                showAlert("Gagal menghapus ke server."); 
            } finally { 
                setLoading(false); 
            }
        });
    };

    const clearAllData = () => {
        showConfirm('Yakin ingin menghapus semua data jadwal dari view saat ini? (Tindakan ini tidak menghapus data asli di server, harap reload untuk mengembalikan)', () => {
            setScheduleData([]);
        });
    };

    // ==========================================
    // EXPORT TO EXCEL
    // ==========================================
    const exportToExcel = async () => {
        try {
            // Memuat pustaka secara dinamis untuk menghindari masalah "Could not resolve" pada lingkungan tertentu
            if (typeof window !== 'undefined' && !window.ExcelJS) {
                setLoadingText("Mengunduh modul ExcelJS...");
                setLoading(true);
                
                await new Promise((resolve, reject) => {
                    const script = document.createElement('script');
                    script.src = 'https://cdnjs.cloudflare.com/ajax/libs/exceljs/4.3.0/exceljs.min.js';
                    script.onload = resolve;
                    script.onerror = () => reject(new Error('Gagal memuat ExcelJS'));
                    document.head.appendChild(script);
                });
                
                setLoading(false);
            }

            if (!window.ExcelJS) {
                showAlert("Gagal memuat pustaka Export Excel. Pastikan koneksi internet Anda stabil.");
                return;
            }

            const rawMatrix = generateTableMatrix();
            const matrix = rawMatrix.map(row => 
                row.map(cell => typeof cell === 'object' && cell !== null ? cell.text : cell)
            );

            // Menggunakan objek ExcelJS yang dimuat secara global
            const workbook = new window.ExcelJS.Workbook();
            const worksheet = workbook.addWorksheet('Jadwal Kuliah');
            worksheet.addRows(matrix);

            let colIndex = 4;
            semesters.forEach(() => {
                let endCol = colIndex + (classesList.length * 3) - 1;
                worksheet.mergeCells(1, colIndex, 1, endCol); 
                colIndex = endCol + 1;
            });

            colIndex = 4;
            semesters.forEach(() => {
                classesList.forEach(() => {
                    worksheet.mergeCells(2, colIndex, 2, colIndex + 2); 
                    colIndex += 3;
                });
            });

            worksheet.mergeCells(1, 1, 3, 1); 
            worksheet.mergeCells(1, 2, 3, 2); 
            worksheet.mergeCells(1, 3, 3, 3); 

            let totalCols = 3 + (semesters.length * classesList.length * 3);
            let rowIndex = 4;
            
            days.forEach(day => {
                worksheet.mergeCells(rowIndex, 1, rowIndex + timeSlots.length - 1, 1);
                timeSlots.forEach((slot) => {
                    if (slot.isBreak) {
                        worksheet.mergeCells(rowIndex, 4, rowIndex, totalCols);
                    }
                    rowIndex++;
                });
            });

            scheduleData.forEach(sched => {
                if (sched.durasi > 1) {
                    let dayIdx = days.indexOf(sched.hari);
                    let semIdx = semesters.indexOf(sched.semester);
                    let kelasIdx = classesList.indexOf(sched.kelas);
                    
                    if (dayIdx !== -1 && semIdx !== -1 && kelasIdx !== -1) {
                        let startRowBase = 4 + (dayIdx * timeSlots.length);
                        let colBase = 4 + (semIdx * classesList.length * 3) + (kelasIdx * 3);
                        
                        let rowsOccupied = [];
                        let currentJamIndex = timeSlots.findIndex(t => String(t.jam) === String(sched.jam));
                        let slotsCounted = 0;
                        
                        while (slotsCounted < sched.durasi && currentJamIndex < timeSlots.length) {
                            if (!timeSlots[currentJamIndex].isBreak) {
                                rowsOccupied.push(startRowBase + currentJamIndex);
                                slotsCounted++;
                            }
                            currentJamIndex++;
                        }
                        
                        if (rowsOccupied.length > 1) {
                            let contiguousSegments = [];
                            let currentSegment = [rowsOccupied[0]];
                            for (let i = 1; i < rowsOccupied.length; i++) {
                                if (rowsOccupied[i] === rowsOccupied[i-1] + 1) {
                                    currentSegment.push(rowsOccupied[i]);
                                } else {
                                    contiguousSegments.push(currentSegment);
                                    currentSegment = [rowsOccupied[i]];
                                }
                            }
                            contiguousSegments.push(currentSegment);
                            
                            contiguousSegments.forEach(seg => {
                                if (seg.length > 1) {
                                    let startRow = seg[0];
                                    let endRow = seg[seg.length - 1];
                                    try {
                                        worksheet.mergeCells(startRow, colBase + 1, endRow, colBase + 1); 
                                        worksheet.mergeCells(startRow, colBase + 2, endRow, colBase + 2); 
                                    } catch (e) {
                                        console.error("Gagal merge sel jadwal", e);
                                    }
                                }
                            });
                        }
                    }
                }
            });

            worksheet.eachRow({ includeEmpty: true }, (row, rowNumber) => {
                row.eachCell({ includeEmpty: true }, (cell, colNumber) => {
                    if(colNumber > totalCols) return;

                    cell.border = { top: {style:'thin'}, left: {style:'thin'}, bottom: {style:'thin'}, right: {style:'thin'} };
                    cell.alignment = { vertical: 'middle', horizontal: 'center', wrapText: false };
                    
                    let fontConfig = { size: 10, name: 'Calibri' };

                    if (rowNumber <= 3) {
                        cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFD8E4BC' } };
                        fontConfig.bold = true;
                    } else {
                        let dayIdx = Math.floor((rowNumber - 4) / timeSlots.length);
                        let isAlternateDay = dayIdx % 2 !== 0;
                        let isIsoma = worksheet.getCell(rowNumber, 2).value === 'ISOMA';

                        if (isIsoma) {
                            cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFD8E4BC' } };
                            fontConfig.italic = true;
                            if(colNumber >= 4) fontConfig.bold = true;
                        } else {
                            if (isAlternateDay) {
                                cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFB7DEE8' } }; 
                            } else {
                                cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFFFFFFF' } };
                            }
                            
                            if(cell.value === "=========") {
                                fontConfig.bold = true;
                                fontConfig.color = { argb: 'FF94A3B8' };
                            }
                        }
                        if(colNumber === 1) fontConfig.bold = true;
                    }
                    cell.font = fontConfig;
                });
            });

            for (let col = 1; col <= totalCols; col++) {
                let maxLength = 0;
                for (let row = 3; row <= worksheet.rowCount; row++) {
                    let cellVal = worksheet.getCell(row, col).value;
                    if (cellVal !== null && cellVal !== undefined) {
                        let textLen = cellVal.toString().length;
                        if (textLen > maxLength) maxLength = textLen;
                    }
                }
                worksheet.getColumn(col).width = Math.max(maxLength + 3, 6);
            }

            const buffer = await workbook.xlsx.writeBuffer();
            const blob = new Blob([buffer], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
            
            const url = window.URL.createObjectURL(blob);
            const anchor = document.createElement('a');
            anchor.href = url;
            anchor.download = "Jadwal_Kuliah_Export_Rapi.xlsx";
            document.body.appendChild(anchor);
            anchor.click();
            document.body.removeChild(anchor);
            window.URL.revokeObjectURL(url);
        } catch (error) {
            console.error(error);
            showAlert("Terjadi kesalahan saat mengekspor ke Excel: " + error.message);
        } finally {
            setLoading(false);
        }
    };

    // ==========================================
    // MATRIX GENERATOR FOR RENDER & EXPORT
    // ==========================================
    const getScheduleAt = (hari, jam, semester, kelas) => {
        const startClass = scheduleData.find(s => s.hari === hari && String(s.jam) === String(jam) && s.semester === semester && s.kelas === kelas);
        if (startClass) return { type: 'start', data: startClass };

        const availableSlots = timeSlots.filter(t => !t.isBreak).map(t => String(t.jam));
        const currentIndex = availableSlots.indexOf(String(jam));
        
        for (let s of scheduleData) {
            if (s.hari === hari && s.semester === semester && s.kelas === kelas) {
                const startIndex = availableSlots.indexOf(String(s.jam));
                if (startIndex !== -1 && currentIndex > startIndex && currentIndex < startIndex + s.durasi) {
                    return { type: 'continuation', data: s };
                }
            }
        }
        return null;
    };

    const generateTableMatrix = () => {
        let matrix = [];
        let row0 = ['Hari', 'Jam', 'Waktu'];
        semesters.forEach(sem => { row0.push(sem); for(let i=1; i < classesList.length * 3; i++) row0.push(""); });
        matrix.push(row0);

        let row1 = ["", "", ""];
        semesters.forEach(() => { classesList.forEach(cls => { row1.push(cls); row1.push(""); row1.push(""); }); });
        matrix.push(row1);

        let row2 = ["", "", ""];
        semesters.forEach(() => { classesList.forEach(() => { row2.push("MK", "D", "R"); }); });
        matrix.push(row2);

        days.forEach(day => {
            timeSlots.forEach((slot) => {
                let row = [];
                row.push(day); row.push(slot.jam, slot.waktu);

                if (slot.isBreak) {
                    row.push("ISOMA");
                    let totalCols = semesters.length * classesList.length * 3;
                    for(let i=1; i < totalCols; i++) row.push("");
                } else {
                    semesters.forEach(sem => {
                        classesList.forEach(cls => {
                            const sched = getScheduleAt(day, slot.jam, sem, cls);
                            if (sched && sched.type === 'start') {
                                row.push({ text: sched.data.mk, id: sched.data.id });
                                row.push({ text: sched.data.dosen, id: sched.data.id });
                                row.push({ text: sched.data.ruang, id: sched.data.id });
                            } else if (sched && sched.type === 'continuation') {
                                row.push({ text: "=========", id: sched.data.id });
                                row.push({ text: sched.data.dosen, id: sched.data.id });
                                row.push({ text: sched.data.ruang, id: sched.data.id });
                            } else {
                                row.push("", "", ""); 
                            }
                        });
                    });
                }
                matrix.push(row);
            });
        });
        return matrix;
    };

    const toggleFullscreen = () => {
        if (!document.fullscreenElement) {
            tableWrapperRef.current.requestFullscreen().catch(err => { showAlert(`Gagal Fullscreen: ${err.message}`); });
            setIsFullscreen(true);
        } else {
            document.exitFullscreen();
            setIsFullscreen(false);
        }
    };

    const displayMatrix = generateTableMatrix();

    // ==========================================
    // RENDER COMPONENTS
    // ==========================================
    return (
        <div className="bg-slate-50 text-slate-800 font-sans p-4 md:p-8 min-h-screen">
            <style jsx global>{`
                .table-container::-webkit-scrollbar { height: 8px; width: 8px; }
                .table-container::-webkit-scrollbar-track { background: #f1f5f9; border-radius: 4px; }
                .table-container::-webkit-scrollbar-thumb { background: #cbd5e1; border-radius: 4px; }
                .table-container::-webkit-scrollbar-thumb:hover { background: #94a3b8; }
                
                .schedule-table { border-collapse: separate; border-spacing: 0; border-top: 1px solid #475569; border-left: 1px solid #475569; width: 100%; font-size: 0.875rem; line-height: 1.25rem; background-color: white;}
                .schedule-table th, .schedule-table td { border-right: 1px solid #475569; border-bottom: 1px solid #475569; padding: 0.5rem; text-align: center; white-space: nowrap; }
                .schedule-table th { background-color: #D8E4BC; font-weight: 600; color: #1e293b; }
                .schedule-table thead th { position: sticky; z-index: 20; }
                .isoma-row td { background-color: #D8E4BC !important; font-style: italic; }
                .day-cell { font-weight: bold; vertical-align: middle; }
                .fullscreen-wrapper:fullscreen { background-color: #f8fafc; padding: 1.5rem; max-height: 100vh; overflow: auto; }
            `}</style>

            {}
            {/* OVERLAY LOADING KONEKSI SERVER */}
            {loading && (
                <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-[90] flex flex-col items-center justify-center transition-opacity duration-300">
                    <div className="animate-spin rounded-full h-14 w-14 border-4 border-slate-300 border-t-blue-600 mb-4"></div>
                    <p className="text-white font-semibold text-lg tracking-wide">{loadingText}</p>
                    <p className="text-slate-300 text-sm mt-1">Harap tunggu sebentar</p>
                </div>
            )}

            {}
            {/* CUSTOM ALERT & CONFIRM DIALOG */}
            {dialogConfig.isOpen && (
                <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-[100] flex items-center justify-center p-4">
                    <div className="bg-white rounded-2xl shadow-xl w-full max-w-md overflow-hidden transform transition-all duration-300">
                        <div className={`p-4 ${dialogConfig.type === 'confirm' ? 'bg-orange-500' : 'bg-blue-600'} flex justify-between items-center`}>
                            <h2 className="text-white font-bold flex items-center gap-2">
                                {dialogConfig.type === 'confirm' ? 'Konfirmasi' : 'Informasi'}
                            </h2>
                        </div>
                        <div className="p-6">
                            <p className="text-slate-700 whitespace-pre-wrap">{dialogConfig.message}</p>
                        </div>
                        <div className="p-4 border-t border-slate-100 bg-slate-50 flex justify-end gap-3">
                            {dialogConfig.type === 'confirm' && (
                                <button onClick={dialogConfig.onCancel} className="bg-slate-200 hover:bg-slate-300 text-slate-700 px-5 py-2 rounded-lg font-medium transition-colors shadow-sm">Batal</button>
                            )}
                            <button onClick={dialogConfig.onConfirm} className={`${dialogConfig.type === 'confirm' ? 'bg-orange-500 hover:bg-orange-600' : 'bg-blue-600 hover:bg-blue-700'} text-white px-5 py-2 rounded-lg font-medium transition-colors shadow-sm`}>
                                Mengerti
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {}
            <div className="w-full max-w-[98%] mx-auto space-y-6 relative z-10">
                
                {/* Header */}
                <div className="bg-white p-6 rounded-xl shadow-sm border border-slate-200 flex justify-between items-center flex-wrap gap-4">
                    <div>
                        <h1 className="text-2xl font-bold text-slate-900">Web Generator Jadwal Kuliah Program Studi Pendidikan Administrasi Perkantoran</h1>
                        <p className="text-sm text-slate-500"><strong className="text-blue-600">Web ini hanya berhak dipakai di Prodi PAP.</strong></p>
                    </div>
                    <div className="flex items-center gap-3">
                        <button onClick={() => setSidebarOpen(true)} className="text-xs font-semibold text-white bg-slate-800 hover:bg-slate-700 px-4 py-2 rounded-lg flex items-center gap-2 transition-all shadow-sm">
                            <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" fill="currentColor" viewBox="0 0 256 256"><path d="M216,40H40A16,16,0,0,0,24,56V200a16,16,0,0,0,16,16H216a16,16,0,0,0,16-16V56A16,16,0,0,0,216,40Zm0,16V96H40V56ZM40,112H216v40H40Zm0,88V168H216v32Z"></path></svg>
                            Database Master
                        </button>
                        <div className="flex items-center gap-2 text-xs font-semibold px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-full">
                            <span className={`w-2 h-2 rounded-full ${serverStatus ? 'bg-green-500 animate-pulse' : 'bg-red-500'}`}></span>
                            <span className={serverStatus ? 'text-green-700' : 'text-red-700'}>{serverStatus ? 'Server Online' : 'Server Offline'}</span>
                        </div>
                    </div>
                </div>

                {}
                <div className="grid grid-cols-1 xl:grid-cols-5 gap-6">
                    
                    {/* Form Input */}
                    <div className="bg-white p-6 rounded-xl shadow-sm border border-slate-200 xl:col-span-1 h-fit">
                        
                        <div className="mb-5 p-3 bg-slate-50 border border-slate-200 rounded-lg">
                            <h3 className="text-xs font-bold text-slate-600 mb-2 uppercase tracking-wider flex items-center gap-1">
                                <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" fill="currentColor" viewBox="0 0 256 256"><path d="M128,80a48,48,0,1,0,48,48A48.05,48.05,0,0,0,128,80Zm0,80a32,32,0,1,1,32-32A32,32,0,0,1,128,160Zm87.67-15.22L199.1,123.6a8.21,8.21,0,0,1,0-7.2l16.57-21.18A8,8,0,0,0,212.8,84l-25.59-14.77a8,8,0,0,0-8.62,1.13L159,88.4a8.17,8.17,0,0,1-7.2,0L130.36,68.74a8,8,0,0,0-10.72,0L98.15,88.4a8.17,8.17,0,0,1-7.2,0L71.41,70.38a8,8,0,0,0-8.62-1.13L37.2,84a8,8,0,0,0-2.87,11.23l16.57,21.18a8.21,8.21,0,0,1,0,7.2L34.33,144.78A8,8,0,0,0,37.2,156l25.59,14.77a8,8,0,0,0,8.62-1.13L91,151.6a8.17,8.17,0,0,1,7.2,0l21.44,19.66a8,8,0,0,0,10.72,0l21.44-19.66a8.17,8.17,0,0,1,7.2,0l19.53,18.06a8,8,0,0,0,8.62,1.13L212.8,156A8,8,0,0,0,215.67,144.78Z"></path></svg>
                                Pengaturan Kolom Tabel
                            </h3>
                            <div className="grid grid-cols-2 gap-3">
                                <div>
                                    <label className="block text-[10px] font-medium text-slate-500 mb-1">BAGIAN KIRI</label>
                                    <select value={configSem1} onChange={e => setConfigSem1(e.target.value)} className="w-full text-xs border-slate-300 rounded-md border p-1.5 focus:ring-blue-500 focus:border-blue-500">
                                        {[1,2,3,4,5,6,7,8].map(n => <option key={`s1-${n}`} value={`SEMESTER ${n}`}>Semester {n}</option>)}
                                    </select>
                                </div>
                                <div>
                                    <label className="block text-[10px] font-medium text-slate-500 mb-1">BAGIAN KANAN</label>
                                    <select value={configSem2} onChange={e => setConfigSem2(e.target.value)} className="w-full text-xs border-slate-300 rounded-md border p-1.5 focus:ring-blue-500 focus:border-blue-500">
                                        {[1,2,3,4,5,6,7,8].map(n => <option key={`s2-${n}`} value={`SEMESTER ${n}`}>Semester {n}</option>)}
                                    </select>
                                </div>
                            </div>
                        </div>

                        <h2 className="text-lg font-semibold mb-4 border-b pb-2">Input Jadwal Baru</h2>
                        <form onSubmit={handleAddSchedule} className="space-y-4">
                            
                            <div className="space-y-3">
                                <div>
                                    <label className="block text-xs font-medium text-slate-700 mb-1">Semester</label>
                                    <select value={inputSem} onChange={e => setInputSem(e.target.value)} className="w-full text-sm border-slate-300 rounded-md border p-2 focus:ring-blue-500 focus:border-blue-500">
                                        <option value={configSem1}>{configSem1}</option>
                                        <option value={configSem2}>{configSem2}</option>
                                    </select>
                                </div>
                                <div>
                                    <label className="block text-xs font-medium text-slate-700 mb-1">Kelas</label>
                                    <select value={inputKelas} onChange={e => setInputKelas(e.target.value)} className="w-full text-sm border-slate-300 rounded-md border p-2 focus:ring-blue-500 focus:border-blue-500">
                                        {classesList.map(c => <option key={c} value={c}>{c}</option>)}
                                    </select>
                                </div>
                            </div>

                            <div>
                                <label className="block text-xs font-medium text-slate-700 mb-1">Hari</label>
                                <div className="grid grid-cols-5 gap-1.5">
                                    {days.map(hari => (
                                        <div key={hari}>
                                            <input type="radio" name="inputHari" id={`hari${hari}`} value={hari} checked={inputHari === hari} onChange={e => setInputHari(e.target.value)} className="peer hidden" required />
                                            <label htmlFor={`hari${hari}`} className="block w-full text-center text-[11px] border border-slate-300 rounded-md py-1.5 cursor-pointer peer-checked:bg-blue-600 peer-checked:text-white peer-checked:border-blue-600 hover:bg-slate-50 transition-colors font-medium">{hari}</label>
                                        </div>
                                    ))}
                                </div>
                            </div>

                            <div className="grid grid-cols-2 xl:grid-cols-1 2xl:grid-cols-2 gap-3">
                                <div>
                                    <label className="block text-xs font-medium text-slate-700 mb-1">Jam Ke-</label>
                                    <select value={inputJam} onChange={e => setInputJam(e.target.value)} className="w-full text-sm border-slate-300 rounded-md border p-2 focus:ring-blue-500 focus:border-blue-500">
                                        {timeSlots.filter(t => !t.isBreak).map(t => (
                                            <option key={t.jam} value={t.jam}>{t.jam} ({t.waktu.split('-')[0]})</option>
                                        ))}
                                    </select>
                                </div>
                                <div>
                                    <label className="block text-xs font-medium text-slate-700 mb-1">Durasi (SKS/Jam)</label>
                                    <input type="number" min="1" max="4" value={inputDurasi} onChange={e => setInputDurasi(e.target.value)} className="w-full text-sm border-slate-300 rounded-md border p-2 focus:ring-blue-500 focus:border-blue-500" required />
                                </div>
                            </div>

                            {liveWarning && (
                                <div className="mt-1 p-2 bg-red-50 border border-red-200 rounded-md animate-pulse">
                                    <p className="text-xs text-red-600 font-semibold whitespace-pre-wrap">{liveWarning}</p>
                                </div>
                            )}

                            <hr className="border-slate-100 my-2" />

                            <div>
                                <label className="block text-xs font-medium text-slate-700 mb-1 flex items-center justify-between">
                                    <span>Mata Kuliah</span>
                                </label>
                                <input type="text" value={inputMK} onChange={e => setInputMK(e.target.value)} list="mkList" placeholder="Cth: ILMU PENDIDIKAN" className="w-full text-sm border-slate-300 rounded-md border p-2 focus:ring-blue-500 focus:border-blue-500 uppercase" autoComplete="off" required />
                                <datalist id="mkList">
                                    {masterMatkul.map(m => <option key={m.id} value={m.nama} />)}
                                </datalist>
                                <div className="mt-1 text-right">
                                    <button type="button" onClick={() => openSidebarFor('matkul')} className="text-[11px] text-blue-600 hover:text-blue-800 font-medium transition-colors focus:outline-none">+ Kelola Database Matkul</button>
                                </div>
                            </div>

                            <div className="space-y-3 mt-3">
                                <div>
                                    <label className="block text-xs font-medium text-slate-700 mb-1 flex items-center justify-between">
                                        <span>Kode Dosen <span className="text-[10px] font-normal text-slate-400 bg-slate-100 px-1.5 py-0.5 rounded ml-1">*Bisa lebih dari 1</span></span>
                                    </label>
                                    <input type="text" value={inputDosen} onChange={e => setInputDosen(e.target.value)} list="dosenList" placeholder="Cth: ANTON, VEDI" className="w-full text-sm border-slate-300 rounded-md border p-2 focus:ring-blue-500 focus:border-blue-500 uppercase" autoComplete="off" required />
                                    <datalist id="dosenList">
                                        {masterDosen.map(d => {
                                            let inisial = d.nama.split(/[\(\-\/]/)[0].trim();
                                            return <option key={d.id} value={inisial}>{d.nama}</option>
                                        })}
                                    </datalist>
                                    <div className="mt-1 text-right">
                                        <button type="button" onClick={() => openSidebarFor('dosen')} className="text-[11px] text-blue-600 hover:text-blue-800 font-medium transition-colors focus:outline-none">+ Kelola Database Dosen</button>
                                    </div>
                                </div>
                                
                                <div>
                                    <label className="block text-xs font-medium text-slate-700 mb-1 flex items-center justify-between">
                                        <span>Ruang</span>
                                    </label>
                                    <input type="text" value={inputRuang} onChange={e => setInputRuang(e.target.value)} list="ruangList" placeholder="Ketik atau pilih..." className="w-full text-sm border-slate-300 rounded-md border p-2 focus:ring-blue-500 focus:border-blue-500 uppercase" autoComplete="off" required />
                                    <datalist id="ruangList">
                                        {masterRuang.map(r => <option key={r.id} value={r.nama} />)}
                                    </datalist>
                                    <div className="mt-1 text-right">
                                        <button type="button" onClick={() => openSidebarFor('ruang')} className="text-[11px] text-blue-600 hover:text-blue-800 font-medium transition-colors focus:outline-none">+ Kelola Database Ruang</button>
                                    </div>
                                </div>
                            </div>

                            <button type="submit" className="w-full bg-blue-600 hover:bg-blue-700 text-white py-2 rounded-md font-medium transition-colors mt-4 shadow-sm">
                                Kunci jadwal
                            </button>
                            
                            <button type="button" onClick={clearAllData} className="w-full bg-red-50 hover:bg-red-100 text-red-600 border border-red-200 py-2 rounded-md font-medium transition-colors text-sm mt-2">
                                Hapus Semua Data View
                            </button>
                        </form>
                    </div>

                    {}
                    {/* Table Preview */}
                    <div className="bg-white p-6 rounded-xl shadow-sm border border-slate-200 xl:col-span-4 flex flex-col">
                        <div className="flex justify-between items-center mb-4 border-b pb-2">
                            <h2 className="text-lg font-semibold w-full">Preview Data (Format Output)</h2>
                            <button type="button" onClick={toggleFullscreen} className="flex-shrink-0 flex items-center gap-1.5 text-xs font-medium text-slate-600 bg-slate-100 hover:bg-slate-200 px-3 py-1.5 rounded border border-slate-200 transition-colors">
                                <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" fill="currentColor" viewBox="0 0 256 256"><path d="M216,48V88a8,8,0,0,1-16,0V56H168a8,8,0,0,1,0-16h40A8,8,0,0,1,216,48ZM88,200H56V168a8,8,0,0,0-16,0v40a8,8,0,0,0,8,8H88a8,8,0,0,0,0-16Zm112-40a8,8,0,0,0-8,8v32H168a8,8,0,0,0,0,16h40a8,8,0,0,0,8-8V168A8,8,0,0,0,200,160ZM88,40H48a8,8,0,0,0-8,8V88a8,8,0,0,0,16,0V56H88a8,8,0,0,0,0-16Z"></path></svg>
                                Fullscreen
                            </button>
                        </div>
                        
                        <div ref={tableWrapperRef} className={`table-container overflow-x-auto w-full max-h-[750px] overflow-y-auto pb-2 border-b border-slate-100 ${isFullscreen ? 'fullscreen-wrapper bg-white' : 'bg-white'}`}>
                            <table className="schedule-table">
                                <thead>
                                    <tr>
                                        <th rowSpan="3" className="w-16" style={{top: 0}}>Hari</th>
                                        <th rowSpan="3" className="w-12" style={{top: 0}}>Jam</th>
                                        <th rowSpan="3" className="w-28" style={{top: 0}}>Waktu</th>
                                        {semesters.map(sem => <th key={sem} colSpan={classesList.length * 3} style={{top: 0}}>{sem}</th>)}
                                    </tr>
                                    <tr>
                                        {semesters.map((sem, i) => classesList.map(cls => <th key={`${sem}-${cls}-${i}`} colSpan="3" style={{top: 36}}>{cls}</th>))}
                                    </tr>
                                    <tr>
                                        {semesters.map((sem, i) => classesList.map((cls, j) => (
                                            <React.Fragment key={`hdr-${i}-${j}`}>
                                                <th style={{top: 72}}>MK</th><th style={{top: 72}}>D</th><th style={{top: 72}}>R</th>
                                            </React.Fragment>
                                        )))}
                                    </tr>
                                </thead>
                                <tbody>
                                    {displayMatrix.slice(3).map((mRow, index) => {
                                        const currentDayName = mRow[0];
                                        const isNewDay = index % timeSlots.length === 0;
                                        const dayIdx = days.indexOf(currentDayName);
                                        const isAlternateDay = dayIdx % 2 !== 0;
                                        const isIsoma = mRow[1] === 'ISOMA';
                                        
                                        let trClass = isIsoma ? 'isoma-row' : (isAlternateDay ? 'bg-[#B7DEE8]' : 'bg-white');

                                        return (
                                            <tr key={index} className={trClass}>
                                                {isNewDay && <td rowSpan={timeSlots.length} className="day-cell bg-white">{currentDayName}</td>}
                                                <td>{mRow[1]}</td>
                                                <td>{mRow[2]}</td>
                                                {isIsoma ? (
                                                    <td colSpan={semesters.length * classesList.length * 3} className="font-bold tracking-widest text-slate-800">ISOMA</td>
                                                ) : (
                                                    mRow.slice(3).map((cellData, cIdx) => {
                                                        let isObject = typeof cellData === 'object' && cellData !== null;
                                                        let textVal = isObject ? cellData.text : cellData;
                                                        let cellId = isObject ? cellData.id : null;
                                                        
                                                        let tdClass = textVal === "=========" ? "text-slate-500 font-bold" : "";
                                                        if (cellId) tdClass += " cursor-pointer hover:bg-red-100 hover:text-red-700 transition-colors duration-200";

                                                        return (
                                                            <td key={cIdx} className={tdClass} onClick={() => cellId && handleDeleteSchedule(cellId)} title={cellId ? "Klik untuk menghapus jadwal ini" : ""}>
                                                                {textVal}
                                                            </td>
                                                        )
                                                    })
                                                )}
                                            </tr>
                                        )
                                    })}
                                </tbody>
                            </table>
                        </div>

                        {}
                        {/* Tombol Export dan Analisa */}
                        <div className="mt-5 w-full flex flex-col sm:flex-row justify-end gap-3">
                            <button onClick={handleAnalyzeConflicts} className="w-full sm:w-auto bg-amber-500 hover:bg-amber-600 text-white px-6 py-3 rounded-lg font-semibold transition-colors flex items-center justify-center gap-2 shadow-sm text-base">
                                <svg xmlns="http://www.w3.org/2000/svg" width="22" height="22" fill="currentColor" viewBox="0 0 256 256"><path d="M229.66,218.34l-50.07-50.06a88.11,88.11,0,1,0-11.31,11.31l50.06,50.07a8,8,0,0,0,11.32-11.32ZM40,112a72,72,0,1,1,72,72A72.08,72.08,0,0,1,40,112Z"></path></svg>
                                Analisa Ulang Bentrokan
                            </button>
                            <button onClick={exportToExcel} className="w-full sm:w-auto bg-green-600 hover:bg-green-700 text-white px-6 py-3 rounded-lg font-semibold transition-colors flex items-center justify-center gap-2 shadow-sm text-base">
                                <svg xmlns="http://www.w3.org/2000/svg" width="22" height="22" fill="currentColor" viewBox="0 0 256 256"><path d="M152,128a8,8,0,0,1-8,8H112v32a8,8,0,0,1-16,0V128a8,8,0,0,1,8-8h32A8,8,0,0,1,152,128Zm64-64V208a16,16,0,0,1-16,16H56a16,16,0,0,1-16-16V48A16,16,0,0,1,56,32h92.69A15.86,15.86,0,0,1,160,36.69l35.31,35.31A15.86,15.86,0,0,1,216,64ZM144,48v16a8,8,0,0,0,8,8h16Zm56,24.69V64H168V48H56V208H200Z"></path></svg>
                                Export ke Excel
                            </button>
                        </div>
                    </div>

                </div>
            </div>

            {}
            {/* SIDEBAR MASTER DATA KUSTOM */}
            {sidebarOpen && (
                <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm z-[60] transition-opacity duration-300" onClick={() => setSidebarOpen(false)}></div>
            )}
            <div className={`fixed right-0 top-0 h-full w-full sm:w-[400px] bg-slate-50 z-[70] shadow-2xl transform transition-transform duration-300 flex flex-col ${sidebarOpen ? 'translate-x-0' : 'translate-x-full'}`}>
                {/* Header Sidebar */}
                <div className="p-5 bg-white border-b border-slate-200 flex justify-between items-center shadow-sm">
                    <div>
                        <h2 className="text-lg font-bold text-slate-800 flex items-center gap-2">Database Master</h2>
                        <p className="text-[11px] text-slate-500 mt-0.5">Sinkronasi Otomatis</p>
                    </div>
                    <button onClick={() => setSidebarOpen(false)} className="text-slate-400 hover:text-red-500 bg-slate-100 hover:bg-red-50 p-2 rounded-full transition-colors">
                        <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" fill="currentColor" viewBox="0 0 256 256"><path d="M205.66,194.34a8,8,0,0,1-11.32,11.32L128,139.31,61.66,205.66a8,8,0,0,1-11.32-11.32L116.69,128,50.34,61.66A8,8,0,0,1,61.66,50.34L128,116.69l66.34-66.35a8,8,0,0,1,11.32,11.32L139.31,128Z"></path></svg>
                    </button>
                </div>
                
                {/* Tab Menu */}
                <div className="flex border-b border-slate-200 text-sm bg-white">
                    <button onClick={() => setActiveSidebarTab('dosen')} className={`flex-1 py-3 text-center font-medium border-b-2 transition-colors ${activeSidebarTab === 'dosen' ? 'border-blue-600 text-blue-600 bg-blue-50/50' : 'border-transparent text-slate-500 hover:text-slate-800'}`}>Dosen</button>
                    <button onClick={() => setActiveSidebarTab('ruang')} className={`flex-1 py-3 text-center font-medium border-b-2 transition-colors ${activeSidebarTab === 'ruang' ? 'border-blue-600 text-blue-600 bg-blue-50/50' : 'border-transparent text-slate-500 hover:text-slate-800'}`}>Ruang</button>
                    <button onClick={() => setActiveSidebarTab('matkul')} className={`flex-1 py-3 text-center font-medium border-b-2 transition-colors ${activeSidebarTab === 'matkul' ? 'border-blue-600 text-blue-600 bg-blue-50/50' : 'border-transparent text-slate-500 hover:text-slate-800'}`}>Matkul</button>
                </div>

                {/* Loading Overlay Inside Sidebar */}
                {sidebarLoading && (
                    <div className="absolute inset-x-0 bottom-0 top-[120px] bg-slate-50/80 backdrop-blur-sm z-10 flex flex-col items-center justify-center">
                        <div className="animate-spin rounded-full h-8 w-8 border-2 border-slate-300 border-t-blue-600 mb-2"></div>
                        <p className="text-xs font-semibold text-slate-600 tracking-wide">Menyimpan ke Cloud...</p>
                    </div>
                )}

                {/* Konten Area */}
                <div className="flex-1 overflow-y-auto p-5">
                    {/* DOSEN SECTION */}
                    {activeSidebarTab === 'dosen' && (
                        <div className="space-y-4">
                            <form onSubmit={(e) => handleAddMaster(e, 'dosen')} className="flex gap-2">
                                <input type="text" value={newDosen} onChange={(e) => setNewDosen(e.target.value)} placeholder="Cth: HERY (Hery Sawiji)" className="flex-1 text-sm border-slate-300 rounded-md border p-2 focus:ring-blue-500 focus:border-blue-500 uppercase" required autoComplete="off" />
                                <button type="submit" disabled={sidebarLoading} className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-md font-medium text-sm transition-colors whitespace-nowrap shadow-sm disabled:opacity-50">Tambah</button>
                            </form>
                            <div className="bg-white border border-slate-200 rounded-xl shadow-sm overflow-hidden">
                                <ul className="divide-y divide-slate-100 max-h-[500px] overflow-y-auto text-sm">
                                    {masterDosen.map(d => (
                                        <li key={d.id} className="p-3 flex justify-between items-center hover:bg-slate-50 border-b border-slate-100 last:border-0">
                                            <span className="font-medium text-slate-700">{d.nama}</span>
                                            <button type="button" onClick={() => handleDeleteMaster(d.id, 'dosen')} className="text-slate-400 hover:text-red-500 transition-colors">
                                                <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" fill="currentColor" viewBox="0 0 256 256"><path d="M216,48H176V40a24,24,0,0,0-24-24H104A24,24,0,0,0,80,40v8H40a8,8,0,0,0,0,16h8V208a16,16,0,0,0,16,16H192a16,16,0,0,0,16-16V64h8a8,8,0,0,0,0-16ZM96,40a8,8,0,0,1,8-8h48a8,8,0,0,1,8,8v8H96Zm96,168H64V64H192ZM112,104v64a8,8,0,0,1-16,0V104a8,8,0,0,1,16,0Zm48,0v64a8,8,0,0,1-16,0V104a8,8,0,0,1,16,0Z"></path></svg>
                                            </button>
                                        </li>
                                    ))}
                                </ul>
                            </div>
                        </div>
                    )}

                    {/* RUANG SECTION */}
                    {activeSidebarTab === 'ruang' && (
                        <div className="space-y-4">
                            <form onSubmit={(e) => handleAddMaster(e, 'ruang')} className="flex gap-2">
                                <input type="text" value={newRuang} onChange={(e) => setNewRuang(e.target.value)} placeholder="Cth: LAB. KOMPUTER" className="flex-1 text-sm border-slate-300 rounded-md border p-2 focus:ring-blue-500 focus:border-blue-500 uppercase" required autoComplete="off" />
                                <button type="submit" disabled={sidebarLoading} className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-md font-medium text-sm transition-colors whitespace-nowrap shadow-sm disabled:opacity-50">Tambah</button>
                            </form>
                            <div className="bg-white border border-slate-200 rounded-xl shadow-sm overflow-hidden">
                                <ul className="divide-y divide-slate-100 max-h-[500px] overflow-y-auto text-sm">
                                    {masterRuang.map(r => (
                                        <li key={r.id} className="p-3 flex justify-between items-center hover:bg-slate-50 border-b border-slate-100 last:border-0">
                                            <span className="font-medium text-slate-700">{r.nama}</span>
                                            <button type="button" onClick={() => handleDeleteMaster(r.id, 'ruang')} className="text-slate-400 hover:text-red-500 transition-colors">
                                                <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" fill="currentColor" viewBox="0 0 256 256"><path d="M216,48H176V40a24,24,0,0,0-24-24H104A24,24,0,0,0,80,40v8H40a8,8,0,0,0,0,16h8V208a16,16,0,0,0,16,16H192a16,16,0,0,0,16-16V64h8a8,8,0,0,0,0-16ZM96,40a8,8,0,0,1,8-8h48a8,8,0,0,1,8,8v8H96Zm96,168H64V64H192ZM112,104v64a8,8,0,0,1-16,0V104a8,8,0,0,1,16,0Zm48,0v64a8,8,0,0,1-16,0V104a8,8,0,0,1,16,0Z"></path></svg>
                                            </button>
                                        </li>
                                    ))}
                                </ul>
                            </div>
                        </div>
                    )}

                    {/* MATKUL SECTION */}
                    {activeSidebarTab === 'matkul' && (
                        <div className="space-y-4">
                            <form onSubmit={(e) => handleAddMaster(e, 'matkul')} className="flex gap-2">
                                <input type="text" value={newMatkul} onChange={(e) => setNewMatkul(e.target.value)} placeholder="Cth: ILMU PENDIDIKAN" className="flex-1 text-sm border-slate-300 rounded-md border p-2 focus:ring-blue-500 focus:border-blue-500 uppercase" required autoComplete="off" />
                                <button type="submit" disabled={sidebarLoading} className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-md font-medium text-sm transition-colors whitespace-nowrap shadow-sm disabled:opacity-50">Tambah</button>
                            </form>
                            <div className="bg-white border border-slate-200 rounded-xl shadow-sm overflow-hidden">
                                <ul className="divide-y divide-slate-100 max-h-[500px] overflow-y-auto text-sm">
                                    {masterMatkul.map(m => (
                                        <li key={m.id} className="p-3 flex justify-between items-center hover:bg-slate-50 border-b border-slate-100 last:border-0">
                                            <span className="font-medium text-slate-700">{m.nama}</span>
                                            <button type="button" onClick={() => handleDeleteMaster(m.id, 'matkul')} className="text-slate-400 hover:text-red-500 transition-colors">
                                                <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" fill="currentColor" viewBox="0 0 256 256"><path d="M216,48H176V40a24,24,0,0,0-24-24H104A24,24,0,0,0,80,40v8H40a8,8,0,0,0,0,16h8V208a16,16,0,0,0,16,16H192a16,16,0,0,0,16-16V64h8a8,8,0,0,0,0-16ZM96,40a8,8,0,0,1,8-8h48a8,8,0,0,1,8,8v8H96Zm96,168H64V64H192ZM112,104v64a8,8,0,0,1-16,0V104a8,8,0,0,1,16,0Zm48,0v64a8,8,0,0,1-16,0V104a8,8,0,0,1,16,0Z"></path></svg>
                                            </button>
                                        </li>
                                    ))}
                                </ul>
                            </div>
                        </div>
                    )}
                </div>
            </div>

            {}
            {/* MODAL ANALISA BENTROK */}
            {conflictModalOpen && (
                <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-[80] flex items-center justify-center p-4 transition-opacity duration-300" onClick={(e) => e.target === e.currentTarget && setConflictModalOpen(false)}>
                    <div className="bg-white rounded-2xl shadow-xl w-full max-w-2xl overflow-hidden transform transition-all duration-300">
                        <div className="p-4 bg-slate-800 flex justify-between items-center">
                            <h2 className="text-white font-bold flex items-center gap-2">
                                <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" fill="currentColor" viewBox="0 0 256 256"><path d="M229.66,218.34l-50.07-50.06a88.11,88.11,0,1,0-11.31,11.31l50.06,50.07a8,8,0,0,0,11.32-11.32ZM40,112a72,72,0,1,1,72,72A72.08,72.08,0,0,1,40,112Z"></path></svg>
                                Hasil Analisa Jadwal Bentrok
                            </h2>
                            <button onClick={() => setConflictModalOpen(false)} className="text-slate-400 hover:text-white transition-colors focus:outline-none">
                                <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" fill="currentColor" viewBox="0 0 256 256"><path d="M205.66,194.34a8,8,0,0,1-11.32,11.32L128,139.31,61.66,205.66a8,8,0,0,1-11.32-11.32L116.69,128,50.34,61.66A8,8,0,0,1,61.66,50.34L128,116.69l66.34-66.35a8,8,0,0,1,11.32,11.32L139.31,128Z"></path></svg>
                            </button>
                        </div>
                        <div className="p-6 max-h-[60vh] overflow-y-auto">
                            {conflictData.length === 0 ? (
                                <div className="flex flex-col items-center justify-center py-8 text-center">
                                    <div className="w-16 h-16 bg-green-100 text-green-600 rounded-full flex items-center justify-center mb-4">
                                        <svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" fill="currentColor" viewBox="0 0 256 256"><path d="M173.66,98.34a8,8,0,0,1,0,11.32l-56,56a8,8,0,0,1-11.32,0l-24-24a8,8,0,0,1,11.32-11.32L112,148.69l50.34-50.35A8,8,0,0,1,173.66,98.34ZM224,128a96,96,0,1,1-96-96A96.11,96.11,0,0,1,224,128Zm-16,0a80,80,0,1,0-80,80A80.09,80.09,0,0,0,208,128Z"></path></svg>
                                    </div>
                                    <h3 className="text-lg font-bold text-slate-800">Semua Jadwal Aman!</h3>
                                    <p className="text-sm text-slate-500 mt-1">Tidak ditemukan jadwal dosen maupun ruang yang berbenturan di Database.</p>
                                </div>
                            ) : (
                                <ul className="space-y-3">
                                    {conflictData.map((c, i) => (
                                        <li key={i} className="p-3 bg-slate-50 border border-slate-200 rounded-lg text-sm flex gap-3 items-start">
                                            <span className="flex-shrink-0 mt-0.5 text-[10px] font-bold px-2 py-1 rounded border bg-orange-100 text-orange-700 border-orange-200 tracking-wide whitespace-nowrap">{c.type}</span>
                                            <div className="text-slate-600 leading-relaxed">{c.msg}</div>
                                        </li>
                                    ))}
                                </ul>
                            )}
                        </div>
                        <div className="p-4 border-t border-slate-100 bg-slate-50 flex justify-end">
                            <button onClick={() => setConflictModalOpen(false)} className="bg-slate-200 hover:bg-slate-300 text-slate-700 px-5 py-2 rounded-lg font-medium transition-colors shadow-sm">Tutup</button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}