import React, { useMemo } from 'react';
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  BarElement,
  ArcElement,
  Title,
  Tooltip,
  Legend,
} from 'chart.js';
import { Bar, Doughnut } from 'react-chartjs-2';
import { Download } from 'lucide-react';
import { useData } from '../context/DataContext.jsx';
import {
  buildApplicationsCsv,
  computeApplicationsByStaff,
  computeDashboardStats,
  computeMonthlyApplications,
  computeRegistrationsByCompanyType,
  computeStatusDistribution,
  downloadCsvFile,
} from '../services/reportService.js';
import {
  EmptyState,
  ErrorState,
  LoadingState,
  PageHeader,
} from '../components/common/CommonUI.jsx';

ChartJS.register(CategoryScale, LinearScale, BarElement, ArcElement, Title, Tooltip, Legend);

const chartOptions = {
  responsive: true,
  maintainAspectRatio: false,
  plugins: {
    legend: {
      labels: { color: '#CBD5E1' },
    },
  },
  scales: {
    x: { ticks: { color: '#94A3B8' }, grid: { color: 'rgba(148,163,184,0.1)' } },
    y: {
      beginAtZero: true,
      ticks: { color: '#94A3B8', precision: 0 },
      grid: { color: 'rgba(148,163,184,0.1)' },
    },
  },
};

const doughnutOptions = {
  responsive: true,
  maintainAspectRatio: false,
  plugins: {
    legend: {
      position: 'bottom',
      labels: { color: '#CBD5E1' },
    },
  },
};

export default function ReportsPage() {
  const { companies, applications, documents, loading, error, pushToast } = useData();

  const stats = useMemo(
    () => computeDashboardStats({ companies, applications, documents }),
    [companies, applications, documents]
  );
  const byMonth = useMemo(() => computeMonthlyApplications(applications), [applications]);
  const byStaff = useMemo(() => computeApplicationsByStaff(applications), [applications]);
  const byCompanyType = useMemo(
    () => computeRegistrationsByCompanyType(applications),
    [applications]
  );
  const byStatus = useMemo(() => computeStatusDistribution(applications), [applications]);

  const handleExportCsv = () => {
    if (applications.length === 0) {
      pushToast('No application records available to export.', 'info');
      return;
    }
    const csv = buildApplicationsCsv(applications);
    const today = new Date().toISOString().slice(0, 10);
    downloadCsvFile(csv, `vtr-applications-${today}.csv`);
    pushToast('Exported non-sensitive VTR application report CSV.', 'success');
  };

  return (
    <div>
      <PageHeader
        title="Reports & Analytics"
        subtitle="Live Firestore operational analytics and non-sensitive CSV reporting."
        breadcrumbs={[{ label: 'Dashboard', to: '/' }, { label: 'Reports & Analytics' }]}
        actions={
          <button type="button" className="btn btn-gold" onClick={handleExportCsv}>
            <Download size={16} />
            <span>Export CSV</span>
          </button>
        }
      />

      {error && <ErrorState message={error} />}

      {loading ? (
        <LoadingState message="Computing analytics from Firestore..." />
      ) : (
        <>
          <div className="vtr-stat-grid">
            <div className="glass stat-card">
              <span className="stat-label">Total Companies</span>
              <div className="stat">{stats.totalCompanies}</div>
            </div>
            <div className="glass stat-card gold">
              <span className="stat-label">Total VTR Applications</span>
              <div className="stat">{stats.totalApplications}</div>
            </div>
            <div className="glass stat-card cyan">
              <span className="stat-label">Pending Applications</span>
              <div className="stat">{stats.pendingApplications}</div>
            </div>
            <div className="glass stat-card emerald">
              <span className="stat-label">Approved Registrations</span>
              <div className="stat">{stats.approvedRegistrations}</div>
            </div>
            <div className="glass stat-card bad">
              <span className="stat-label">Rejected Applications</span>
              <div className="stat">{stats.rejectedApplications}</div>
            </div>
          </div>

          {applications.length === 0 ? (
            <EmptyState
              title="No application data for charts yet"
              description="Once VTR applications are saved to Firestore, monthly, staff, company-type, and status charts will render here."
            />
          ) : (
            <div className="grid g2">
              <div className="glass">
                <h3>Applications by Month</h3>
                <div style={{ height: '280px' }}>
                  <Bar
                    options={chartOptions}
                    data={{
                      labels: byMonth.labels,
                      datasets: [
                        {
                          label: 'Applications',
                          data: byMonth.counts,
                          backgroundColor: 'rgba(234, 179, 8, 0.72)',
                          borderColor: '#EAB308',
                          borderWidth: 1,
                        },
                      ],
                    }}
                  />
                </div>
              </div>

              <div className="glass">
                <h3>Applications by Staff</h3>
                <div style={{ height: '280px' }}>
                  <Bar
                    options={chartOptions}
                    data={{
                      labels: byStaff.labels,
                      datasets: [
                        {
                          label: 'Assigned Applications',
                          data: byStaff.counts,
                          backgroundColor: 'rgba(34, 211, 238, 0.72)',
                          borderColor: '#22D3EE',
                          borderWidth: 1,
                        },
                      ],
                    }}
                  />
                </div>
              </div>

              <div className="glass">
                <h3>Registrations by Company Type</h3>
                <div style={{ height: '280px' }}>
                  <Bar
                    options={chartOptions}
                    data={{
                      labels: byCompanyType.labels,
                      datasets: [
                        {
                          label: 'Applications',
                          data: byCompanyType.counts,
                          backgroundColor: 'rgba(16, 185, 129, 0.72)',
                          borderColor: '#10B981',
                          borderWidth: 1,
                        },
                      ],
                    }}
                  />
                </div>
              </div>

              <div className="glass">
                <h3>Registration Status Distribution</h3>
                <div style={{ height: '280px' }}>
                  <Doughnut
                    options={doughnutOptions}
                    data={{
                      labels: byStatus.labels,
                      datasets: [
                        {
                          data: byStatus.counts,
                          backgroundColor: [
                            'rgba(148, 163, 184, 0.75)',
                            'rgba(34, 211, 238, 0.75)',
                            'rgba(251, 191, 36, 0.75)',
                            'rgba(16, 185, 129, 0.8)',
                            'rgba(248, 113, 113, 0.78)',
                          ],
                          borderColor: '#0B0F19',
                          borderWidth: 2,
                        },
                      ],
                    }}
                  />
                </div>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}
